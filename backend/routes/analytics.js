import express from "express";
import { dataUploadedToCollection, CRITICAL_COLUMNS, ANALYTICS_FIELDS } from 'common-library';
import { User, UserRole } from '../orm.js';
import { requireAuth } from './auth.js';
import { checkUserStatus } from '../middleware/checkUserStatus.js';

const router = express.Router();

/**
 * Helper function to get the effective userID for data filtering
 * If user is VIEWER, returns their createdByUserId (supplier ID)
 * Otherwise returns the user's own ID
 * Always returns a number to ensure type consistency with MongoDB queries
 * Falls back to query/body userID if session is not available
 */
const getEffectiveUserID = async (req) => {
  let userIdToUse = null;
  
  // First, try to get userID from authenticated session
  if (req.isAuthenticated() && req.user) {
    const userId = req.user.id || req.user.userId;
    if (userId) {
      const numericUserId = typeof userId === 'number' ? userId : parseInt(userId, 10);
      if (!isNaN(numericUserId)) {
        userIdToUse = numericUserId;
      }
    }
  }
  
  // Fallback to query parameter if session didn't provide a valid userID
  if (!userIdToUse) {
    const providedUserID = req.query?.userID || req.body?.userID;
    
    if (providedUserID) {
      const numericUserID = typeof providedUserID === 'number' 
        ? providedUserID 
        : parseInt(providedUserID, 10);
      
      if (!isNaN(numericUserID)) {
        userIdToUse = numericUserID;
      }
    }
  }
  
  if (!userIdToUse) {
    return null;
  }
  
  // Now check if this user is a VIEWER and needs to use supplier ID
  try {
    const user = await User.findByPk(userIdToUse, {
      include: [
        {
          model: UserRole,
          as: 'userRole',
          attributes: ['id', 'role'],
        },
      ],
    });

    if (!user) {
      return userIdToUse; // Still return the userID even if user not found (might be valid)
    }

    if (user && user.userRole) {
      const roleName = user.userRole.role;
      
      if (roleName === 'VIEWER' && user.createdByUserId) {
        // Ensure createdByUserId is also a number
        const effectiveId = typeof user.createdByUserId === 'number' 
          ? user.createdByUserId 
          : parseInt(user.createdByUserId, 10);
        if (!isNaN(effectiveId)) {
          return effectiveId;
        }
      }
    }
    
    return userIdToUse;
  } catch (error) {
    // Still return the userID even if role check fails
    return userIdToUse;
  }
};

/**
 * Check if a component has complete data for all critical columns
 */
const hasCompleteCriticalData = (componentData, criticalFields) => {
  for (const field of criticalFields) {
    const value = componentData[field];
    // Check if value is missing, null, undefined, empty string, or '-'
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      value === '-' ||
      (typeof value === 'string' && value.trim() === '')
    ) {
      return false;
    }
  }
  return true;
};

/**
 * Helper function to fetch and process all components for a user
 */
const fetchAndProcessComponents = async (effectiveUserID) => {
  // Ensure userID is a number for MongoDB query
  const numericUserID = typeof effectiveUserID === 'number' 
    ? effectiveUserID 
    : parseInt(effectiveUserID, 10);
  
  if (isNaN(numericUserID)) {
    return { allComponents: [], skuSet: new Set(), paSet: new Set() };
  }
  
  // Query MongoDB - userID is stored as Number in MongoDB
  // Try direct number match first (most common case)
  const query = { userID: numericUserID };
  let uploads = await dataUploadedToCollection.find(query);
  
  // If no results, try string match as fallback (for backward compatibility)
  if (!uploads || uploads.length === 0) {
    const stringQuery = { userID: String(numericUserID) };
    uploads = await dataUploadedToCollection.find(stringQuery);
  }
  
  if (!uploads || uploads.length === 0) {
    return { allComponents: [], skuSet: new Set(), paSet: new Set() };
  }

  const allComponents = [];
  const skuSet = new Set();
  const paSet = new Set();

  for (const upload of uploads) {
    if (upload.processedData?.processed?.data) {
      const processedData = upload.processedData.processed.data;
      
      for (const row of processedData) {
        if (row.data) {
          const componentData = row.data;
          
          // Collect SKU and PA
          if (componentData[ANALYTICS_FIELDS.PRODUCT_SKU]) {
            skuSet.add(String(componentData[ANALYTICS_FIELDS.PRODUCT_SKU]).trim());
          }
          if (componentData[ANALYTICS_FIELDS.PACKAGING_ASSEMBLY_ID]) {
            paSet.add(String(componentData[ANALYTICS_FIELDS.PACKAGING_ASSEMBLY_ID]).trim());
          }
          
          allComponents.push(componentData);
        }
      }
    }
  }

  return { allComponents, skuSet, paSet };
};

/**
 * Calculate Core KPIs analytics
 * GET /api/analytics/core-kpis
 */
router.get('/core-kpis', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    // Fetch and process all components
    const { allComponents, skuSet, paSet } = await fetchAndProcessComponents(effectiveUserID);

    if (allComponents.length === 0) {
      return res.json({
        success: true,
        data: {
          totalUniqueSKUs: 0,
          totalUniquePAs: 0,
          skusWithCompleteData: 0,
          skusWithCompleteDataPercent: 0,
          pasWithCompleteData: 0,
          pasWithCompleteDataPercent: 0,
          componentsWithCompleteData: 0,
          componentsWithCompleteDataPercent: 0,
          averageRecyclabilityGrade: null,
          recyclabilityGradeDistribution: {},
          reusablePackagingPercent: 0,
          foodContactSafePercent: 0,
          cosmeticsContactSafePercent: 0,
          totalComponents: 0,
          totalSKUs: 0,
          totalPAs: 0
        }
      });
    }

    const criticalFields = CRITICAL_COLUMNS.map(col => col.fieldName);

    const totalUniqueSKUs = skuSet.size;
    const totalUniquePAs = paSet.size;
    const totalComponents = allComponents.length;

    // Calculate completeness metrics
    // Group components by SKU and PA
    const componentsBySKU = new Map(); // SKU -> [components]
    const componentsByPA = new Map(); // PA -> [components]
    let componentsWithCompleteData = 0;

    for (const component of allComponents) {
      const hasComplete = hasCompleteCriticalData(component, criticalFields);
      
      if (hasComplete) {
        componentsWithCompleteData++;
      }

      // Group by SKU
      const sku = String(component[ANALYTICS_FIELDS.PRODUCT_SKU] || '').trim();
      if (sku) {
        if (!componentsBySKU.has(sku)) {
          componentsBySKU.set(sku, []);
        }
        componentsBySKU.get(sku).push({ component, hasComplete });
      }

      // Group by PA
      const pa = String(component[ANALYTICS_FIELDS.PACKAGING_ASSEMBLY_ID] || '').trim();
      if (pa) {
        if (!componentsByPA.has(pa)) {
          componentsByPA.set(pa, []);
        }
        componentsByPA.get(pa).push({ component, hasComplete });
      }
    }

    // A SKU has complete data if ALL its components have complete data
    let skusWithCompleteData = 0;
    for (const [sku, components] of componentsBySKU.entries()) {
      if (components.every(c => c.hasComplete)) {
        skusWithCompleteData++;
      }
    }

    // A PA has complete data if ALL its components have complete data
    let pasWithCompleteData = 0;
    for (const [pa, components] of componentsByPA.entries()) {
      if (components.every(c => c.hasComplete)) {
        pasWithCompleteData++;
      }
    }

    // Calculate recyclability grade distribution
    const recyclabilityGradeCounts = { A: 0, B: 0, C: 0, D: 0, Unknown: 0 };
    let recyclabilityGradeSum = 0;
    let recyclabilityGradeCount = 0;

    for (const component of allComponents) {
      const grade = component[ANALYTICS_FIELDS.RECYCLABILITY_GRADE];
      if (grade) {
        const gradeStr = String(grade).trim().toUpperCase();
        if (['A', 'B', 'C', 'D'].includes(gradeStr)) {
          recyclabilityGradeCounts[gradeStr]++;
          recyclabilityGradeCount++;
          // Convert grade to number for average (A=4, B=3, C=2, D=1)
          recyclabilityGradeSum += (5 - ['A', 'B', 'C', 'D'].indexOf(gradeStr));
        } else {
          recyclabilityGradeCounts.Unknown++;
        }
      }
    }

    const averageRecyclabilityGrade = recyclabilityGradeCount > 0
      ? (recyclabilityGradeSum / recyclabilityGradeCount)
      : null;

    // Calculate reusable packaging percentage (based on unique SKUs)
    const reusableSKUs = new Set();
    for (const component of allComponents) {
      const reusable = component[ANALYTICS_FIELDS.IS_REUSABLE];
      const sku = String(component[ANALYTICS_FIELDS.PRODUCT_SKU] || '').trim();
      if (sku && reusable && (String(reusable).toLowerCase() === 'yes' || String(reusable).toLowerCase() === 'true')) {
        reusableSKUs.add(sku);
      }
    }
    const reusableCount = reusableSKUs.size;

    // Calculate food contact safe percentage
    let foodContactSafeCount = 0;
    for (const component of allComponents) {
      const foodContact = component[ANALYTICS_FIELDS.FOOD_CONTACT_SAFE];
      if (foodContact && (String(foodContact).toLowerCase() === 'yes' || String(foodContact).toLowerCase() === 'true')) {
        foodContactSafeCount++;
      }
    }

    // Calculate cosmetics contact safe percentage
    let cosmeticsContactSafeCount = 0;
    for (const component of allComponents) {
      const cosmeticsContact = component[ANALYTICS_FIELDS.COSMETICS_CONTACT_SAFE];
      if (cosmeticsContact && (String(cosmeticsContact).toLowerCase() === 'yes' || String(cosmeticsContact).toLowerCase() === 'true')) {
        cosmeticsContactSafeCount++;
      }
    }

    // Calculate percentages
    const skusWithCompleteDataPercent = totalUniqueSKUs > 0
      ? Math.round((skusWithCompleteData / totalUniqueSKUs) * 100 * 100) / 100
      : 0;

    const pasWithCompleteDataPercent = totalUniquePAs > 0
      ? Math.round((pasWithCompleteData / totalUniquePAs) * 100 * 100) / 100
      : 0;

    const componentsWithCompleteDataPercent = totalComponents > 0
      ? Math.round((componentsWithCompleteData / totalComponents) * 100 * 100) / 100
      : 0;

    const reusablePackagingPercent = totalUniqueSKUs > 0
      ? Math.round((reusableCount / totalUniqueSKUs) * 100 * 100) / 100
      : 0;

    const foodContactSafePercent = totalComponents > 0
      ? Math.round((foodContactSafeCount / totalComponents) * 100 * 100) / 100
      : 0;

    const cosmeticsContactSafePercent = totalComponents > 0
      ? Math.round((cosmeticsContactSafeCount / totalComponents) * 100 * 100) / 100
      : 0;

    // Convert average grade back to letter
    let averageGradeLetter = null;
    if (averageRecyclabilityGrade !== null) {
      const gradeIndex = Math.round(averageRecyclabilityGrade);
      const gradeLetters = ['D', 'C', 'B', 'A'];
      averageGradeLetter = gradeLetters[gradeIndex - 1] || null;
    }

    return res.json({
      success: true,
      data: {
        totalUniqueSKUs,
        totalUniquePAs,
        skusWithCompleteData,
        skusWithCompleteDataPercent,
        pasWithCompleteData,
        pasWithCompleteDataPercent,
        componentsWithCompleteData,
        componentsWithCompleteDataPercent,
        averageRecyclabilityGrade: averageGradeLetter,
        recyclabilityGradeDistribution: recyclabilityGradeCounts,
        reusablePackagingPercent,
        foodContactSafePercent,
        cosmeticsContactSafePercent,
        totalComponents,
        totalSKUs: totalUniqueSKUs,
        totalPAs: totalUniquePAs
      }
    });
  } catch (error) {
    console.error('Error calculating analytics:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate analytics',
      message: error.message
    });
  }
});

/**
 * Calculate Packaging Composition & Material Insights
 * GET /api/analytics/packaging-composition
 */
router.get('/packaging-composition', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    // Fetch and process all components
    const { allComponents, skuSet } = await fetchAndProcessComponents(effectiveUserID);

    if (allComponents.length === 0) {
      return res.json({
        success: true,
        data: {
          averagePlasticPerSKU: 0,
          totalSKUs: 0,
          categoryDistribution: []
        }
      });
    }

    const totalUniqueSKUs = skuSet.size;

    // Traverse array and create hashmap for each category
    // Group by material_category and sum total_component_weight_in_packaging_assembly values
    const materialDistribution = new Map(); // material_category -> total weight

    for (const component of allComponents) {
      const materialCategory = String(component['material_category'] || '').trim();
      const totalComponentWeightValue = component['total_component_weight_in_packaging_assembly'];

      // Skip if missing material category
      if (!materialCategory) {
        continue;
      }

      // Skip if total_component_weight_in_packaging_assembly is "-", empty, null, or invalid
      if (totalComponentWeightValue === undefined || 
          totalComponentWeightValue === null || 
          totalComponentWeightValue === '' || 
          String(totalComponentWeightValue).trim() === '-' ||
          String(totalComponentWeightValue).trim() === '') {
        continue;
      }

      // Parse the numeric value
      const totalComponentWeight = parseFloat(totalComponentWeightValue);
      
      // Skip if not a valid positive number
      if (isNaN(totalComponentWeight) || totalComponentWeight <= 0) {
        continue;
      }

      // Add to material category distribution (sum all total_component_weight_in_packaging_assembly values for each category)
      const currentWeight = materialDistribution.get(materialCategory) || 0;
      materialDistribution.set(materialCategory, currentWeight + totalComponentWeight);
    }

    // Calculate total weight across all materials
    let totalWeight = 0;
    for (const weight of materialDistribution.values()) {
      totalWeight += weight;
    }

    // Calculate average weight per SKU
    const averagePlasticPerSKU = totalUniqueSKUs > 0
      ? Math.round((totalWeight / totalUniqueSKUs) * 100) / 100
      : 0;

    // Convert distribution map to array for chart
    const categoryDistributionArray = Array.from(materialDistribution.entries())
      .map(([name, value]) => ({
        name,
        value: Math.round(value * 100) / 100
      }))
      .sort((a, b) => b.value - a.value); // Sort by value descending

    return res.json({
      success: true,
      data: {
        averagePlasticPerSKU,
        totalSKUs: totalUniqueSKUs,
        categoryDistribution: categoryDistributionArray
      }
    });
  } catch (error) {
    console.error('Error calculating packaging composition:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate packaging composition',
      message: error.message
    });
  }
});

/**
 * Calculate Recyclability Performance analytics
 * GET /api/analytics/recyclability-performance
 */
router.get('/recyclability-performance', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    // Fetch and process all components
    const { allComponents, paSet } = await fetchAndProcessComponents(effectiveUserID);

    if (allComponents.length === 0) {
      return res.json({
        success: true,
        data: {
          recyclabilityByGrade: {},
          recyclabilityByGradePercent: {},
          componentsLackingRecyclability: 0,
          componentsLackingRecyclabilityPercent: 0,
          totalComponents: 0,
          totalPAs: 0,
          recyclabilityByPA: [],
        }
      });
    }

    const totalUniquePAs = paSet.size;
    const totalComponents = allComponents.length;

    // Calculate recyclability grade distribution
    const recyclabilityByGrade = { A: 0, B: 0, C: 0, D: 0 };
    let componentsWithRecyclability = 0;
    let componentsLackingRecyclability = 0;

    // Group components by PA for distribution chart
    const componentsByPA = new Map(); // PA -> { components: [], grades: { A: 0, B: 0, C: 0, D: 0, Unknown: 0 } }

    for (const component of allComponents) {
      const grade = component[ANALYTICS_FIELDS.RECYCLABILITY_GRADE];
      const pa = String(component[ANALYTICS_FIELDS.PACKAGING_ASSEMBLY_ID] || '').trim();

      if (grade) {
        const gradeStr = String(grade).trim().toUpperCase();
        if (['A', 'B', 'C', 'D'].includes(gradeStr)) {
          recyclabilityByGrade[gradeStr]++;
          componentsWithRecyclability++;
        } else {
          componentsLackingRecyclability++;
        }
      } else {
        componentsLackingRecyclability++;
      }

      // Group by PA for distribution chart
      if (pa) {
        if (!componentsByPA.has(pa)) {
          componentsByPA.set(pa, {
            paId: pa,
            grades: { A: 0, B: 0, C: 0, D: 0, Unknown: 0 },
            totalComponents: 0,
          });
        }
        const paData = componentsByPA.get(pa);
        paData.totalComponents++;
        if (grade) {
          const gradeStr = String(grade).trim().toUpperCase();
          if (['A', 'B', 'C', 'D'].includes(gradeStr)) {
            paData.grades[gradeStr]++;
          } else {
            paData.grades.Unknown++;
          }
        } else {
          paData.grades.Unknown++;
        }
      }
    }

    // Calculate percentages for each grade
    const recyclabilityByGradePercent = {};
    for (const [grade, count] of Object.entries(recyclabilityByGrade)) {
      recyclabilityByGradePercent[grade] = totalComponents > 0
        ? Math.round((count / totalComponents) * 100 * 100) / 100
        : 0;
    }

    // Calculate percentage of components lacking recyclability assessment
    const componentsLackingRecyclabilityPercent = totalComponents > 0
      ? Math.round((componentsLackingRecyclability / totalComponents) * 100 * 100) / 100
      : 0;

    // Prepare data for distribution by PA chart
    const recyclabilityByPA = Array.from(componentsByPA.entries())
      .map(([paId, data]) => ({
        paId,
        A: data.grades.A,
        B: data.grades.B,
        C: data.grades.C,
        D: data.grades.D,
        Unknown: data.grades.Unknown,
        total: data.totalComponents,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 20); // Limit to top 20 PAs for chart readability

    return res.json({
      success: true,
      data: {
        recyclabilityByGrade,
        recyclabilityByGradePercent,
        componentsLackingRecyclability,
        componentsLackingRecyclabilityPercent,
        totalComponents,
        totalPAs: totalUniquePAs,
        recyclabilityByPA,
      }
    });
  } catch (error) {
    console.error('Error calculating recyclability performance:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate recyclability performance',
      message: error.message
    });
  }
});

/**
 * Calculate PCR (Post-Consumer Recycled) Content Analysis
 * GET /api/analytics/pcr-content-analysis
 */
router.get('/pcr-content-analysis', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    // Fetch and process all components
    const { allComponents } = await fetchAndProcessComponents(effectiveUserID);

    if (allComponents.length === 0) {
      return res.json({
        success: true,
        data: {
          portfolioPCRPercent: 0,
          portfolioPCRAbove30Percent: 0,
          pcrCertificationCompletenessPercent: 0,
          totalPlasticComponents: 0,
          componentsWithPCR: 0,
          componentsWithPCRAbove30: 0,
          componentsWithCertifiedPCR: 0,
        }
      });
    }

    // Filter for plastic components
    const plasticComponents = allComponents.filter(component => {
      const materialCategory = String(component['material_category'] || '').trim().toLowerCase();
      const materialSubtype = String(component['material_subtype'] || '').trim().toLowerCase();
      const isFlexiblePlastic = String(component['is_flexible_plastic'] || '').toLowerCase() === 'yes';
      
      return materialCategory.includes('plastic') || 
             materialSubtype.includes('plastic') || 
             isFlexiblePlastic;
    });

    const totalPlasticComponents = plasticComponents.length;

    if (totalPlasticComponents === 0) {
      return res.json({
        success: true,
        data: {
          portfolioPCRPercent: 0,
          portfolioPCRAbove30Percent: 0,
          pcrCertificationCompletenessPercent: 0,
          totalPlasticComponents: 0,
          componentsWithPCR: 0,
          componentsWithPCRAbove30: 0,
          componentsWithCertifiedPCR: 0,
        }
      });
    }

    // Calculate PCR metrics
    let componentsWithPCR = 0; // Components with any PCR content
    let componentsWithPCRAbove30 = 0; // Components with >30% PCR content
    let componentsWithCertifiedPCR = 0; // Components with PCR certification
    let componentsWithPCRContent = 0; // Components that claim to have recycled content (for certification calculation)

    for (const component of plasticComponents) {
      const pcrContentPct = parseFloat(component['pcr_content_pct']) || 0;
      const recycledContentCert = String(component['recycled_content_cert_en15343'] || '').trim().toLowerCase();

      // Check if component has PCR content (> 0)
      if (pcrContentPct > 0) {
        componentsWithPCR++;
        componentsWithPCRContent++; // For certification calculation

        // Check if PCR content is above 30%
        if (pcrContentPct > 30) {
          componentsWithPCRAbove30++;
        }

        // Check if component has certification
        if (recycledContentCert === 'yes' || recycledContentCert === 'true') {
          componentsWithCertifiedPCR++;
        }
      }
    }

    // Calculate percentages
    const portfolioPCRPercent = totalPlasticComponents > 0
      ? Math.round((componentsWithPCR / totalPlasticComponents) * 100 * 100) / 100
      : 0;

    const portfolioPCRAbove30Percent = totalPlasticComponents > 0
      ? Math.round((componentsWithPCRAbove30 / totalPlasticComponents) * 100 * 100) / 100
      : 0;

    const pcrCertificationCompletenessPercent = componentsWithPCRContent > 0
      ? Math.round((componentsWithCertifiedPCR / componentsWithPCRContent) * 100 * 100) / 100
      : 0;

    return res.json({
      success: true,
      data: {
        portfolioPCRPercent,
        portfolioPCRAbove30Percent,
        pcrCertificationCompletenessPercent,
        totalPlasticComponents,
        componentsWithPCR,
        componentsWithPCRAbove30,
        componentsWithCertifiedPCR,
        componentsWithPCRContent,
      }
    });
  } catch (error) {
    console.error('Error calculating PCR content analysis:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate PCR content analysis',
      message: error.message
    });
  }
});

/**
 * Calculate Hazard & Compliance Risk View
 * GET /api/analytics/hazard-compliance
 */
router.get('/hazard-compliance', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    // Fetch and process all components
    const { allComponents } = await fetchAndProcessComponents(effectiveUserID);

    if (allComponents.length === 0) {
      return res.json({
        success: true,
        data: {
          svhcPresencePercent: 0,
          svhcPresenceCount: 0,
          pfasConcernPercent: 0,
          pfasConcernCount: 0,
          unCertifiedDistribution: { Yes: 0, No: 0 },
          restrictedMetalPresencePercent: 0,
          restrictedMetalPresenceCount: 0,
          riskHeatmap: []
        }
      });
    }

    const totalComponents = allComponents.length;

    // Calculate SVHC Presence
    let svhcPresenceCount = 0;
    for (const component of allComponents) {
      const svhcPresence = component[ANALYTICS_FIELDS.SVHC_PRESENCE];
      if (svhcPresence && (String(svhcPresence).toLowerCase() === 'yes' || String(svhcPresence).toLowerCase() === 'true')) {
        svhcPresenceCount++;
      }
    }
    const svhcPresencePercent = totalComponents > 0
      ? Math.round((svhcPresenceCount / totalComponents) * 100 * 100) / 100
      : 0;

    // Calculate PFAS Concern
    let pfasConcernCount = 0;
    for (const component of allComponents) {
      const pfasConcern = component[ANALYTICS_FIELDS.PFAS_CONCERN];
      if (pfasConcern && (String(pfasConcern).toLowerCase() === 'yes' || String(pfasConcern).toLowerCase() === 'true')) {
        pfasConcernCount++;
      }
    }
    const pfasConcernPercent = totalComponents > 0
      ? Math.round((pfasConcernCount / totalComponents) * 100 * 100) / 100
      : 0;

    // Calculate UN Certification Distribution
    const unCertifiedDistribution = { Yes: 0, No: 0 };
    for (const component of allComponents) {
      const unCertified = component[ANALYTICS_FIELDS.UN_CERTIFIED];
      if (unCertified) {
        const unCertifiedStr = String(unCertified).toLowerCase();
        if (unCertifiedStr === 'yes' || unCertifiedStr === 'true') {
          unCertifiedDistribution.Yes++;
        } else if (unCertifiedStr === 'no' || unCertifiedStr === 'false') {
          unCertifiedDistribution.No++;
        }
      }
    }

    // Calculate Restricted Metal Presence
    let restrictedMetalPresenceCount = 0;
    for (const component of allComponents) {
      const restrictedMetal = component[ANALYTICS_FIELDS.RESTRICTED_METAL_PRESENCE];
      if (restrictedMetal && (String(restrictedMetal).toLowerCase() === 'yes' || String(restrictedMetal).toLowerCase() === 'true')) {
        restrictedMetalPresenceCount++;
      }
    }
    const restrictedMetalPresencePercent = totalComponents > 0
      ? Math.round((restrictedMetalPresenceCount / totalComponents) * 100 * 100) / 100
      : 0;

    // Build Risk Heatmap Data (Component vs Hazard Flags)
    // Group by component name or SKU and count hazard flags
    const componentRiskMap = new Map();
    
    for (const component of allComponents) {
      const componentName = String(component['component_name'] || component[ANALYTICS_FIELDS.PRODUCT_SKU] || 'Unknown').trim();
      const svhcPresence = component[ANALYTICS_FIELDS.SVHC_PRESENCE];
      const pfasConcern = component[ANALYTICS_FIELDS.PFAS_CONCERN];
      const unCertified = component[ANALYTICS_FIELDS.UN_CERTIFIED];
      const restrictedMetal = component[ANALYTICS_FIELDS.RESTRICTED_METAL_PRESENCE];

      if (!componentRiskMap.has(componentName)) {
        componentRiskMap.set(componentName, {
          component: componentName,
          svhc: 0,
          pfas: 0,
          unCertified: 0,
          restrictedMetal: 0,
          totalFlags: 0
        });
      }

      const riskData = componentRiskMap.get(componentName);
      
      if (svhcPresence && (String(svhcPresence).toLowerCase() === 'yes' || String(svhcPresence).toLowerCase() === 'true')) {
        riskData.svhc++;
        riskData.totalFlags++;
      }
      if (pfasConcern && (String(pfasConcern).toLowerCase() === 'yes' || String(pfasConcern).toLowerCase() === 'true')) {
        riskData.pfas++;
        riskData.totalFlags++;
      }
      if (unCertified && (String(unCertified).toLowerCase() === 'no' || String(unCertified).toLowerCase() === 'false')) {
        riskData.unCertified++;
        riskData.totalFlags++;
      }
      if (restrictedMetal && (String(restrictedMetal).toLowerCase() === 'yes' || String(restrictedMetal).toLowerCase() === 'true')) {
        riskData.restrictedMetal++;
        riskData.totalFlags++;
      }
    }

    // Convert map to array and sort by total flags (descending)
    const riskHeatmap = Array.from(componentRiskMap.values())
      .sort((a, b) => b.totalFlags - a.totalFlags)
      .slice(0, 50); // Limit to top 50 components for performance

    return res.json({
      success: true,
      data: {
        svhcPresencePercent,
        svhcPresenceCount,
        pfasConcernPercent,
        pfasConcernCount,
        unCertifiedDistribution,
        restrictedMetalPresencePercent,
        restrictedMetalPresenceCount,
        totalComponents,
        riskHeatmap
      }
    });
  } catch (error) {
    console.error('Error calculating hazard compliance:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate hazard compliance',
      message: error.message
    });
  }
});

/**
 * Calculate Packaging Reuse & Circularity
 * GET /api/analytics/packaging-reuse-circularity
 */
router.get('/packaging-reuse-circularity', requireAuth, checkUserStatus, async (req, res) => {
  try {
    const effectiveUserID = await getEffectiveUserID(req);

    if (!effectiveUserID) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    // Fetch and process all components
    const { allComponents, skuSet } = await fetchAndProcessComponents(effectiveUserID);

    if (allComponents.length === 0) {
      return res.json({
        success: true,
        data: {
          reusablePackagingPercent: 0,
          reusablePackagingCount: 0,
          reusableVsReusedPercent: 0,
          reusableVsReusedCount: 0,
          refillablePackagingPercent: 0,
          refillablePackagingCount: 0,
          reuseSystemParticipationPercent: 0,
          reuseSystemParticipationCount: 0,
          totalUniqueSKUs: 0
        }
      });
    }

    const totalUniqueSKUs = skuSet.size;

    // Calculate % Reusable Packaging (unique SKUs with is_reusable = yes)
    const reusableSKUs = new Set();
    for (const component of allComponents) {
      const sku = String(component[ANALYTICS_FIELDS.PRODUCT_SKU] || '').trim();
      const isReusable = component[ANALYTICS_FIELDS.IS_REUSABLE];
      if (sku && isReusable && (String(isReusable).toLowerCase() === 'yes' || String(isReusable).toLowerCase() === 'true')) {
        reusableSKUs.add(sku);
      }
    }
    const reusablePackagingCount = reusableSKUs.size;
    const reusablePackagingPercent = totalUniqueSKUs > 0
      ? Math.round((reusablePackagingCount / totalUniqueSKUs) * 100 * 100) / 100
      : 0;

    // Calculate % Reusable vs Reused packaging
    // Number of unique SKUs with "Reuse System Participation?" as yes / total number of Unique SKUs with "reusable packaging as yes"
    const reusableAndReusedSKUs = new Set();
    for (const component of allComponents) {
      const sku = String(component[ANALYTICS_FIELDS.PRODUCT_SKU] || '').trim();
      const isReusable = component[ANALYTICS_FIELDS.IS_REUSABLE];
      const reuseSystemParticipation = component[ANALYTICS_FIELDS.REUSE_SYSTEM_PARTICIPATION];
      
      if (sku && isReusable && (String(isReusable).toLowerCase() === 'yes' || String(isReusable).toLowerCase() === 'true')) {
        if (reuseSystemParticipation && (String(reuseSystemParticipation).toLowerCase() === 'yes' || String(reuseSystemParticipation).toLowerCase() === 'true')) {
          reusableAndReusedSKUs.add(sku);
        }
      }
    }
    const reusableVsReusedCount = reusableAndReusedSKUs.size;
    const reusableVsReusedPercent = reusablePackagingCount > 0
      ? Math.round((reusableVsReusedCount / reusablePackagingCount) * 100 * 100) / 100
      : 0;

    // Calculate % Refillable Packaging (unique SKUs with is_refillable = yes)
    const refillableSKUs = new Set();
    for (const component of allComponents) {
      const sku = String(component[ANALYTICS_FIELDS.PRODUCT_SKU] || '').trim();
      const isRefillable = component[ANALYTICS_FIELDS.IS_REFILLABLE];
      if (sku && isRefillable && (String(isRefillable).toLowerCase() === 'yes' || String(isRefillable).toLowerCase() === 'true')) {
        refillableSKUs.add(sku);
      }
    }
    const refillablePackagingCount = refillableSKUs.size;
    const refillablePackagingPercent = totalUniqueSKUs > 0
      ? Math.round((refillablePackagingCount / totalUniqueSKUs) * 100 * 100) / 100
      : 0;

    // Calculate % Packaging Participating in a Reuse System
    // Number of unique SKUs with "Reuse System Participation?" as yes / total number of Unique SKUs
    const reuseSystemSKUs = new Set();
    for (const component of allComponents) {
      const sku = String(component[ANALYTICS_FIELDS.PRODUCT_SKU] || '').trim();
      const reuseSystemParticipation = component[ANALYTICS_FIELDS.REUSE_SYSTEM_PARTICIPATION];
      if (sku && reuseSystemParticipation && (String(reuseSystemParticipation).toLowerCase() === 'yes' || String(reuseSystemParticipation).toLowerCase() === 'true')) {
        reuseSystemSKUs.add(sku);
      }
    }
    const reuseSystemParticipationCount = reuseSystemSKUs.size;
    const reuseSystemParticipationPercent = totalUniqueSKUs > 0
      ? Math.round((reuseSystemParticipationCount / totalUniqueSKUs) * 100 * 100) / 100
      : 0;

    return res.json({
      success: true,
      data: {
        reusablePackagingPercent,
        reusablePackagingCount,
        reusableVsReusedPercent,
        reusableVsReusedCount,
        refillablePackagingPercent,
        refillablePackagingCount,
        reuseSystemParticipationPercent,
        reuseSystemParticipationCount,
        totalUniqueSKUs
      }
    });
  } catch (error) {
    console.error('Error calculating packaging reuse circularity:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate packaging reuse circularity',
      message: error.message
    });
  }
});

export default router;
