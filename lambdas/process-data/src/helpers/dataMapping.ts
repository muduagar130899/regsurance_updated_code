/**
 * Data mapping functions for processing and transforming data
 */
import {
  processSKUCode,
  processProductName,
  processPackagingAssemblyId,
  processComponentName,
  processComponentId,
  processComponentCount,
  processMaterialCategory,
  processMaterialSubtype,
  processComponentWeight,
  processWeightUnit,
  processTotalComponentWeight,
  processPackagingLevel,
  processFlexiblePlastic,
  processComponentColour,
  processPCRContentPct,
  processRecycledContentCert,
  processContactWithDG,
  processPackagingFormat,
  processSVHCPresence,
  processSVHCConcentration,
  processRecyclabilityGrade,
  processReusablePackaging,
  processFoodContactSafe,
  processCosmeticsContactSafe,
  processPFASConcern,
  processMaterialCountryOfOrigin,
  processCompositeMaterial1,
  processUNCertified,
  processCompositeMaterial1Pct,
  processCompositeMaterial2Pct,
  processCompositeMaterial3Pct,
  processCompositeMaterial2,
  processCompositeMaterial3,
  processLegacyCode,
  processDataReviewer,
  processDataFlag,
  processNotes,
  processRecycledContentType,
  processCompostable,
  processReuseSystemParticipation,
  processRefillable,
  processRecyclabilityAssessmentMethod,
  processDimensionsLength,
  processDimensionsWidth,
  processDimensionsHeight,
  processRestrictedMetalPresence
} from 'helpers';
import { getDisplayNameForField } from './headerMapping';

export interface ColumnRowMappingInput {
  data: any[]; // Array of objects: [{}, {}]
  structuredMapping?: any;
}

export interface ColumnRowMappingOutput {
  processed: boolean;
  value: any;
  errors?: string[];
  warnings?: string[];
  info?: string[];
}

/**
 * Get column processor based on structured mapping
 * @param columnName - Refined column name from data (as uploaded by client)
 * @param structuredMapping - Structured header mapping
 * @returns Processor configuration or null if no specific processor
 */
const getColumnProcessor = (columnName: string, structuredMapping: any) => {
  // Find the mapping entry for this column. Match against both original (refined name) and refined (same as original now)
  const mappingEntry = Object.entries(structuredMapping).find(
    ([_, mapping]: [string, any]) => 
      mapping.original === columnName || mapping.refined === columnName
  );
  
  if (!mappingEntry) {
    return null;
  }
  
  const [standardizedField, mapping] = mappingEntry;
  
  // Define processors based on standardized field names. Order matches getStandardizedHeaders() in headerMapping.ts
  const processorMap: { [key: string]: string } = {
    'product_sku': 'processSkuCode',
    'product_name': 'processProductName',
    'packaging_assembly_id': 'processPackagingAssemblyId',
    'component_name': 'processComponentName',
    'component_id': 'processComponentId',
    'components_count': 'processComponentCount',
    'material_category': 'processMaterialCategory',
    'material_subtype': 'processMaterialSubtype',
    'component_weight_g': 'processComponentWeight',
    'weight_unit': 'processWeightUnit',
    'total_component_weight_in_packaging_assembly': 'processTotalComponentWeight',
    'packaging_level': 'processPackagingLevel',
    'is_flexible_plastic': 'processFlexiblePlastic',
    'component_colour': 'processComponentColour',
    'pcr_content_pct': 'processPCRContentPct',
    'recycled_content_cert_en15343': 'processRecycledContentCert',
    'contact_with_dg': 'processContactWithDG',
    'packaging_format': 'processPackagingFormat',
    'svhc_presence': 'processSVHCPresence',
    'svhc_concentration_pct': 'processSVHCConcentration',
    'recyclability_grade': 'processRecyclabilityGrade',
    'is_reusable': 'processReusablePackaging',
    'food_contact_safe': 'processFoodContactSafe',
    'cosmetics_contact_safe': 'processCosmeticsContactSafe',
    'pfas_concern': 'processPFASConcern',
    'material_country_of_origin': 'processMaterialCountryOfOrigin',
    'un_certified': 'processUNCertified',
    'composite_material_1_name': 'processCompositeMaterial1',
    'composite_material_1_pct': 'processCompositeMaterial1Pct',
    'composite_material_2_name': 'processCompositeMaterial2',
    'composite_material_2_pct': 'processCompositeMaterial2Pct',
    'composite_material_3_name': 'processCompositeMaterial3',
    'composite_material_3_pct': 'processCompositeMaterial3Pct',
    'legacy_code': 'processLegacyCode',
    'data_reviewer': 'processDataReviewer',
    'notes': 'processNotes',
    'data_flag': 'processDataFlag',
    'recycled_content_type': 'processRecycledContentType',
    'compostable': 'processCompostable',
    'reuse_system_participation': 'processReuseSystemParticipation',
    'refillable': 'processRefillable',
    'recyclability_assessment_method': 'processRecyclabilityAssessmentMethod',
    'dimensions_length_mm': 'processDimensionsLength',
    'dimensions_width_mm': 'processDimensionsWidth',
    'dimensions_height_mm': 'processDimensionsHeight',
    'restricted_metal_presence': 'processRestrictedMetalPresence',
    // Add more processors as we implement them
  };
  
  const processor = processorMap[standardizedField];
  
  return processor ? {
    fieldName: standardizedField,
    processor: processor
  } : null;
};

/**
 * Process all data row by row and column by column
 * @param input - Data array and structured mapping to process
 * @returns Processed data with status and any errors/warnings
 */
export const columnRowMapping = async (input: ColumnRowMappingInput): Promise<any> => {
  try {
    const { data, structuredMapping } = input;
    
    // Validate input - data should be an array of objects
    if (!Array.isArray(data)) {
      return {
        processed: false,
        data: [],
        errors: ['Data must be an array of objects']
      };
    }
    
    // Process each row (object) in the array. Only process columns that exist in the structured mapping (i.e., were uploaded)
    const processedData = await Promise.all(data.map(async (row, rowIndex) => {
      const processedRow: any = {};
      const rowErrors: string[] = [];
      const rowWarnings: string[] = [];
      const rowInfo: string[] = [];
      
      // Process each column (key) in the row object. Only process columns that are in the structured mapping (matched refined names)
      for (const columnName of Object.keys(row)) {
        // Find if this column name matches a refined name in our mapping
        const mappingEntry = Object.entries(structuredMapping).find(
          ([_, mapping]: [string, any]) => mapping.original === columnName || mapping.refined === columnName
        );
        
        // Skip columns that weren't matched (not in standard headers)
        if (!mappingEntry) {
          continue;
        }
        
        const result = await processColumnData({
          columnName,
          rowData: row,
          rowIndex,
          structuredMapping,
          processedRow
        });
        
        const fieldName = mappingEntry[0]; // Backend field name
        
        // Store the processed value with backend field name
        processedRow[fieldName] = result.value;
        
        // Collect info first, then warnings, then errors
        if (result.info) rowInfo.push(...result.info);
        if (result.warnings) rowWarnings.push(...result.warnings);
        if (result.errors) rowErrors.push(...result.errors);
      }
      
      // DO NOT add missing standard headers - only include what was uploaded
      
      return {
        rowIndex,
        data: processedRow,
        info: rowInfo,
        warnings: rowWarnings,
        errors: rowErrors
      };
    }));
    
    return {
      processed: true,
      data: processedData,
      totalRows: processedData.length,
      totalInfo: processedData.reduce((sum, row) => sum + row.info.length, 0),
      totalWarnings: processedData.reduce((sum, row) => sum + row.warnings.length, 0),
      totalErrors: processedData.reduce((sum, row) => sum + row.errors.length, 0)
    };
    
  } catch (error) {
    return {
      processed: false,
      data: [],
      errors: [`Error processing data: ${error instanceof Error ? error.message : 'Unknown error'}`]
    };
  }
};

/**
 * Process individual column data
 * @param input - Column and row data to process
 * @returns Processed data with status and any errors/warnings
 */
const processColumnData = async (input: { columnName: string; rowData: any; rowIndex: number; structuredMapping?: any; processedRow?: any }): Promise<ColumnRowMappingOutput> => {
  try {
    const { columnName, rowData, structuredMapping, processedRow } = input;
    
    // Get the raw value from the row data
    const rawValue = rowData[columnName];
    
    // Get processor based on structured mapping
    const columnMapping = getColumnProcessor(columnName, structuredMapping);
    
    if (!columnMapping) {
      // No specific processor - return as is
      return {
        processed: true,
        value: rawValue,
        errors: [],
        warnings: [`No specific processor for column '${columnName}'`],
        info: []
      };
    }
    
    // Process based on column type
    let result;
    const displayName = getDisplayNameForField(columnMapping.fieldName);
    
    // Switch cases ordered to match getStandardizedHeaders() in headerMapping.ts
    switch (columnMapping.processor) {
      case 'processSkuCode':
        result = processSKUCode(rawValue, displayName);
        break;
      case 'processProductName':
        result = processProductName(rawValue, displayName);
        break;
      case 'processPackagingAssemblyId':
        result = processPackagingAssemblyId(rawValue, displayName);
        break;
      case 'processComponentName':
        result = await processComponentName(rawValue, displayName);
        break;
      case 'processComponentId':
        result = processComponentId(rawValue, displayName);
        break;
      case 'processComponentCount':
        result = await processComponentCount(rawValue, displayName);
        break;
      case 'processMaterialCategory':
        // Pass material subtype and context for cross-field logic
        const subtypeValue = rowData['material detail'] ?? rowData['material subtype'];
        result = await processMaterialCategory(rawValue, displayName, {
          materialSubtype: subtypeValue,
          rowData,
          structuredMapping
        });
        break;
      case 'processMaterialSubtype':
        // Pass processed category and other context for cross-field logic
        const categoryValue = processedRow?.material_category;
        result = await processMaterialSubtype(rawValue, displayName, {
          materialCategory: categoryValue,
          processedRow,
          rowData,
          structuredMapping
        });
        break;
      case 'processComponentWeight':
        result = processComponentWeight(rawValue, displayName, { weightUnit: rowData ? rowData['weight unit'] : undefined });
        break;
      case 'processWeightUnit':
        result = processWeightUnit(rawValue, displayName);
        break;
      case 'processTotalComponentWeight':
        result = await processTotalComponentWeight(rawValue, displayName, { rowData, processedRow, structuredMapping });
        break;
      case 'processPackagingLevel':
        result = processPackagingLevel(rawValue, displayName);
        break;
      case 'processFlexiblePlastic':
        result = processFlexiblePlastic(rawValue, displayName);
        break;
      case 'processComponentColour':
        result = processComponentColour(rawValue, displayName);
        break;
      case 'processPCRContentPct':
        result = processPCRContentPct(rawValue, displayName);
        break;
      case 'processRecycledContentCert':
        result = processRecycledContentCert(rawValue, displayName);
        break;
      case 'processContactWithDG':
        result = processContactWithDG(rawValue, displayName);
        break;
      case 'processPackagingFormat':
        result = processPackagingFormat(rawValue, displayName);
        break;
      case 'processSVHCPresence':
        result = processSVHCPresence(rawValue, displayName);
        break;
      case 'processSVHCConcentration':
        result = processSVHCConcentration(rawValue, displayName);
        break;
      case 'processRecyclabilityGrade':
        result = processRecyclabilityGrade(rawValue, displayName);
        break;
      case 'processReusablePackaging':
        result = processReusablePackaging(rawValue, displayName);
        break;
      case 'processFoodContactSafe':
        result = processFoodContactSafe(rawValue, displayName);
        break;
      case 'processCosmeticsContactSafe':
        result = processCosmeticsContactSafe(rawValue, displayName);
        break;
      case 'processPFASConcern':
        result = processPFASConcern(rawValue, displayName);
        break;
      case 'processMaterialCountryOfOrigin':
        result = processMaterialCountryOfOrigin(rawValue, displayName);
        break;
      case 'processUNCertified':
        result = processUNCertified(rawValue, displayName);
        break;
      case 'processCompositeMaterial1':
        result = processCompositeMaterial1(rawValue, displayName);
        break;
      case 'processCompositeMaterial1Pct':
        result = processCompositeMaterial1Pct(rawValue, displayName);
        break;
      case 'processCompositeMaterial2':
        result = processCompositeMaterial2(rawValue, displayName);
        break;
      case 'processCompositeMaterial2Pct':
        result = processCompositeMaterial2Pct(rawValue, displayName);
        break;
      case 'processCompositeMaterial3':
        result = processCompositeMaterial3(rawValue, displayName);
        break;
      case 'processCompositeMaterial3Pct':
        result = processCompositeMaterial3Pct(rawValue, displayName);
        break;
      case 'processLegacyCode':
        result = processLegacyCode(rawValue, displayName);
        break;
      case 'processDataReviewer':
        result = processDataReviewer(rawValue, displayName);
        break;
      case 'processNotes':
        result = processNotes(rawValue, displayName);
        break;
      case 'processDataFlag':
        result = processDataFlag(rawValue, displayName);
        break;
      case 'processRecycledContentType':
        result = processRecycledContentType(rawValue, displayName);
        break;
      case 'processCompostable':
        result = processCompostable(rawValue, displayName);
        break;
      case 'processReuseSystemParticipation':
        result = processReuseSystemParticipation(rawValue, displayName);
        break;
      case 'processRefillable':
        result = processRefillable(rawValue, displayName);
        break;
      case 'processRecyclabilityAssessmentMethod':
        result = processRecyclabilityAssessmentMethod(rawValue, displayName);
        break;
      case 'processDimensionsLength':
        result = processDimensionsLength(rawValue, displayName);
        break;
      case 'processDimensionsWidth':
        result = processDimensionsWidth(rawValue, displayName);
        break;
      case 'processDimensionsHeight':
        result = processDimensionsHeight(rawValue, displayName);
        break;
      case 'processRestrictedMetalPresence':
        result = processRestrictedMetalPresence(rawValue, displayName);
        break;
      default:
        return {
          processed: false,
          value: rawValue,
          errors: [`Unknown processor '${columnMapping.processor}' for column '${columnName}'`],
          warnings: [],
          info: []
        };
    }
    
    return {
      processed: result.errors.length === 0,
      value: result.value,
      errors: result.errors,
      warnings: result.warnings,
      info: result.info
    };
    
  } catch (error) {
    return {
      processed: false,
      value: null,
      errors: [`Error processing column '${input.columnName}' in row ${input.rowIndex}: ${error instanceof Error ? error.message : 'Unknown error'}`],
      warnings: [],
      info: []
    };
  }
};
