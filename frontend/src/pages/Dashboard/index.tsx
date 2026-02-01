import { useEffect, useState, useRef } from "react";
import { Card, Col, Row, Typography, Spin, Alert, Progress, Collapse } from "antd";
import { useSelector } from "react-redux";
import type { RootState } from "../../redux/store";
import { Bar, Pie, Rose } from "@ant-design/charts";
import { Chart } from "@antv/g2";
import axiosInstance from "../../utils/axiosInstance";
import {
  SafetyOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import "./index.scss";

const { Title, Text } = Typography;

interface AnalyticsData {
  totalUniqueSKUs: number;
  totalUniquePAs: number;
  skusWithCompleteData: number;
  skusWithCompleteDataPercent: number;
  pasWithCompleteData: number;
  pasWithCompleteDataPercent: number;
  componentsWithCompleteData: number;
  componentsWithCompleteDataPercent: number;
  averageRecyclabilityGrade: string | null;
  recyclabilityGradeDistribution: {
    A: number;
    B: number;
    C: number;
    D: number;
    Unknown: number;
  };
  reusablePackagingPercent: number;
  foodContactSafePercent: number;
  cosmeticsContactSafePercent: number;
  totalComponents: number;
}

interface PackagingCompositionData {
  averagePlasticPerSKU: number;
  totalPlasticWeight: number;
  totalSKUs: number;
  categoryDistribution: Array<{
    name: string;
    value: number;
  }>;
}

interface RecyclabilityPerformanceData {
  recyclabilityByGrade: {
    A: number;
    B: number;
    C: number;
    D: number;
  };
  recyclabilityByGradePercent: {
    A: number;
    B: number;
    C: number;
    D: number;
  };
  componentsLackingRecyclability: number;
  componentsLackingRecyclabilityPercent: number;
  totalComponents: number;
  totalPAs: number;
  recyclabilityByPA: Array<{
    paId: string;
    A: number;
    B: number;
    C: number;
    D: number;
    Unknown: number;
    total: number;
  }>;
}

interface PCRContentAnalysisData {
  portfolioPCRPercent: number;
  portfolioPCRAbove30Percent: number;
  pcrCertificationCompletenessPercent: number;
  totalPlasticComponents: number;
  componentsWithPCR: number;
  componentsWithPCRAbove30: number;
  componentsWithCertifiedPCR: number;
  componentsWithPCRContent: number;
}

interface HazardComplianceData {
  svhcPresencePercent: number;
  svhcPresenceCount: number;
  pfasConcernPercent: number;
  pfasConcernCount: number;
  unCertifiedDistribution: {
    Yes: number;
    No: number;
  };
  restrictedMetalPresencePercent: number;
  restrictedMetalPresenceCount: number;
  totalComponents: number;
  riskHeatmap: Array<{
    component: string;
    svhc: number;
    pfas: number;
    unCertified: number;
    restrictedMetal: number;
    totalFlags: number;
  }>;
}

// interface PackagingReuseCircularityData {
//   reusablePackagingPercent: number;
//   reusablePackagingCount: number;
//   reusableVsReusedPercent: number;
//   reusableVsReusedCount: number;
//   refillablePackagingPercent: number;
//   refillablePackagingCount: number;
//   reuseSystemParticipationPercent: number;
//   reuseSystemParticipationCount: number;
//   totalUniqueSKUs: number;
// }

// Component for Recyclability by PA Chart
interface RecyclabilityByPAChartProps {
  data: Array<{
    paId: string;
    A: number;
    B: number;
    C: number;
    D: number;
    Unknown: number;
    total: number;
  }>;
}

const RecyclabilityByPAChart = ({ data }: RecyclabilityByPAChartProps) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  // Prepare data - only include grades with actual values (> 0)
  // This ensures no empty bars are created for missing grades
  // Filter out any entries with 0, null, undefined, or NaN values
  const chartData = data.flatMap(pa => {
    const items: Array<{ paId: string; grade: string; value: number }> = [];
    if (typeof pa.A === 'number' && pa.A > 0 && !isNaN(pa.A)) {
      items.push({ paId: pa.paId, grade: 'A', value: pa.A });
    }
    if (typeof pa.B === 'number' && pa.B > 0 && !isNaN(pa.B)) {
      items.push({ paId: pa.paId, grade: 'B', value: pa.B });
    }
    if (typeof pa.C === 'number' && pa.C > 0 && !isNaN(pa.C)) {
      items.push({ paId: pa.paId, grade: 'C', value: pa.C });
    }
    if (typeof pa.D === 'number' && pa.D > 0 && !isNaN(pa.D)) {
      items.push({ paId: pa.paId, grade: 'D', value: pa.D });
    }
    if (typeof pa.Unknown === 'number' && pa.Unknown > 0 && !isNaN(pa.Unknown)) {
      items.push({ paId: pa.paId, grade: 'Missing Data', value: pa.Unknown });
    }
    return items;
  }).filter(item => item.value > 0); // Final filter to ensure no zero values

  // Get unique grades in consistent order
  const gradeOrder = ['A', 'B', 'C', 'D', 'Missing Data'];
  const uniqueGrades = Array.from(new Set(chartData.map(item => item.grade)));
  const sortedGrades = gradeOrder.filter(grade => uniqueGrades.includes(grade));

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Color mapping for Bar chart
    const colorMap: Record<string, string> = {
      'A': '#52c41a', // Ant Design green (success)
      'B': '#faad14', // Ant Design amber (warning)
      'C': '#ff4d4f', // Ant Design red (error)
      'D': '#ff85c0',
      'Missing Data': '#f0f0f0',
    };

    // Clean up existing chart
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    // Create new chart instance
    const chart = new Chart({
      container: chartContainerRef.current,
      autoFit: true,
      insetTop: 50,
      insetBottom: 20,
    });

    chart.data(chartData);

    // Create stacked interval (bar) chart
    chart
      .interval()
      .encode('x', 'paId')
      .encode('y', 'value')
      .encode('color', 'grade')
      .transform({ type: 'stackY' }) // Stack the bars vertically
      .scale('color', {
        domain: sortedGrades,
        range: sortedGrades.map(grade => colorMap[grade] || '#d9d9d9'),
      })
      .axis('x', {
        title: false,
        label: {
          style: {
            fontWeight: 700,
            fill: '#262626',
          },
        },
      })
      .axis('y', {
        title: false,
      })
      .legend('color', {
        position: 'top',
        itemLabelFontSize: 16,
        itemSpacing: 20,
      })
      .tooltip({
        title: (d) => d.paId,
        items: [
          (d) => ({
            name: `Grade ${d.grade}`,
            value: `${d.value} component(s)`,
            color: colorMap[d.grade] || '#d9d9d9',
          }),
        ],
      })

    chart.render();
    chartInstanceRef.current = chart;

    // Cleanup on unmount
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [chartData, sortedGrades]);

  return (
    <Row gutter={[24, 24]} className="crm-dashboard__section">
      <Col span={24}>
        <Card
          title={
            <span>
              Distribution of Recyclability Grades (A-D) - On Packaging Assembly ID
            </span>
          }
          className="crm-dashboard__chart-card"
        >
          <div className="crm-dashboard__chart-container crm-dashboard__chart-container--recyclability">
            <div ref={chartContainerRef} />
          </div>
        </Card>
      </Col>
    </Row>
  );
};

export const Dashboard = () => {
  const user = useSelector((state: RootState) => state.user);
  const normalizedRole = user.role?.toLowerCase() || '';
  // const isSuperAdmin = normalizedRole === "superadmin";
  const isSupplier = normalizedRole === "supplier";

  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [packagingCompositionData, setPackagingCompositionData] = useState<PackagingCompositionData | null>(null);
  const [recyclabilityPerformanceData, setRecyclabilityPerformanceData] = useState<RecyclabilityPerformanceData | null>(null);
  const [pcrContentAnalysisData, setPcrContentAnalysisData] = useState<PCRContentAnalysisData | null>(null);
  const [hazardComplianceData, setHazardComplianceData] = useState<HazardComplianceData | null>(null);
  // const [packagingReuseCircularityData, setPackagingReuseCircularityData] = useState<PackagingReuseCircularityData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeAccordionKey, setActiveAccordionKey] = useState<string | string[]>('core-kpis');

  // Prevent duplicate concurrent API calls (e.g., from React StrictMode in development)
  const analyticsFetchedRef = useRef(false);

  useEffect(() => {
    if (!isSupplier) {
      analyticsFetchedRef.current = false;
      setLoading(false);
      return;
    }

    // Prevent duplicate concurrent calls
    if (analyticsFetchedRef.current) {
      return;
    }

    fetchAnalytics();
  }, [isSupplier]);

  const fetchAnalytics = async () => {
    // Prevent duplicate concurrent calls
    if (analyticsFetchedRef.current) {
      return;
    }

    analyticsFetchedRef.current = true;
    try {
      setLoading(true);
      setError(null);

      // Get userID from Redux state to pass explicitly (fallback if session cookie fails)
      const userID = user.id;
      const queryParams = userID ? `?userID=${userID}` : '';

      // Fetch from all endpoints in parallel
      const [coreKPIsResponse, packagingCompositionResponse, recyclabilityPerformanceResponse, pcrContentAnalysisResponse, hazardComplianceResponse, packagingReuseCircularityResponse] = await Promise.all([
        axiosInstance.get(`/analytics/core-kpis${queryParams}`),
        axiosInstance.get(`/analytics/packaging-composition${queryParams}`),
        axiosInstance.get(`/analytics/recyclability-performance${queryParams}`),
        axiosInstance.get(`/analytics/pcr-content-analysis${queryParams}`),
        axiosInstance.get(`/analytics/hazard-compliance${queryParams}`),
        axiosInstance.get(`/analytics/packaging-reuse-circularity${queryParams}`)
      ]);

      if (coreKPIsResponse.data.success) {
        setAnalyticsData(coreKPIsResponse.data.data);
      } else {
        setError("Failed to load core KPIs data");
      }

      if (packagingCompositionResponse.data.success) {
        setPackagingCompositionData(packagingCompositionResponse.data.data);
      } else {
        console.error("Failed to load packaging composition data");
      }

      if (recyclabilityPerformanceResponse.data.success) {
        setRecyclabilityPerformanceData(recyclabilityPerformanceResponse.data.data);
      } else {
        console.error("Failed to load recyclability performance data");
      }

      if (pcrContentAnalysisResponse.data.success) {
        setPcrContentAnalysisData(pcrContentAnalysisResponse.data.data);
      } else {
        console.error("Failed to load PCR content analysis data");
      }

      if (hazardComplianceResponse.data.success) {
        setHazardComplianceData(hazardComplianceResponse.data.data);
      } else {
        console.error("Failed to load hazard compliance data");
      }

      // if (packagingReuseCircularityResponse.data.success) {
      //   setPackagingReuseCircularityData(packagingReuseCircularityResponse.data.data);
      // } else {
      //   console.error("Failed to load packaging reuse circularity data");
      // }
    } catch (err: unknown) {
      console.error("Error fetching analytics:", err);
      const errorMessage = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : undefined;
      setError(errorMessage || "Failed to load analytics data");
      analyticsFetchedRef.current = false; // Allow retry on error
    } finally {
      setLoading(false);
      analyticsFetchedRef.current = false;
    }
  };

  if (isSupplier) {
    if (loading) {
      return (
        <div className="crm-dashboard crm-dashboard--supplier">
          <div className="crm-dashboard__loading">
            <Spin size="large">
              <div style={{ padding: "50px" }}>
                <Text>Loading analytics...</Text>
              </div>
            </Spin>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="crm-dashboard crm-dashboard--supplier">
          <Alert
            message="Error Loading Analytics"
            description={error}
            type="error"
            showIcon
            closable
            onClose={() => setError(null)}
          />
        </div>
      );
    }

    if (!analyticsData) {
      return (
        <div className="crm-dashboard crm-dashboard--supplier">
          <Alert
            message="No Data Available"
            description="No analytics data available. Please upload some data first."
            type="info"
            showIcon
          />
        </div>
      );
    }

    // Prepare recyclability grade chart data
    const recyclabilityData = [
      { grade: "A", count: analyticsData.recyclabilityGradeDistribution.A },
      { grade: "B", count: analyticsData.recyclabilityGradeDistribution.B },
      { grade: "C", count: analyticsData.recyclabilityGradeDistribution.C },
      { grade: "D", count: analyticsData.recyclabilityGradeDistribution.D },
      { grade: "Unknown", count: analyticsData.recyclabilityGradeDistribution.Unknown },
    ].filter(item => item.count > 0);

    // Calculate total for percentage calculation
    const totalCount = recyclabilityData.reduce((sum, item) => sum + item.count, 0);

    // Color mapping for grades
    const gradeColorMap: Record<string, string> = {
      A: "#52c41a",
      B: "#1890ff",
      C: "#faad14",
      D: "#ff4d4f",
      Unknown: "#d9d9d9",
    };

    const recyclabilityConfig = {
      data: recyclabilityData,
      angleField: "count",
      colorField: "grade",
      radius: 0.7,
      innerRadius: 0.5,
      label: {
        text: (datum: { grade: string; count: number }) => {
          const percentage = totalCount > 0 ? ((datum.count / totalCount) * 100).toFixed(1) : "0";
          return `${datum.grade} (${datum.count} - ${percentage}%)`;
        },
        position: "outside" as const,
        style: {
          fontSize: 14,
          fontWeight: 600,
        },
      },
      legend: false,
      tooltip: false,
      color: (datum: { grade: string }) => gradeColorMap[datum.grade] || "#d9d9d9",
      interactions: [{ type: "element-active" }],
      statistic: {
        title: false,
        content: false,
      },
    };





    // Safety metrics data - using values from backend
    const safetyData = [
      {
        type: "Food Contact Safe",
        value: analyticsData.foodContactSafePercent ?? 0,
      },
      {
        type: "Cosmetics Contact Safe",
        value: analyticsData.cosmeticsContactSafePercent ?? 0,
      },
    ];

    const safetyConfig = {
      data: safetyData,
      xField: "type",
      yField: "value",
      colorField: "type",
      color: ["#52c41a", "#1890ff"],
      legend: false,
      tooltip: false,
      axis: {
        x: false,
        y: {
          labelFormatter: (value: number) => {
            return `${value}%`;
          },
        },
      },
      state: {
        unselected: { opacity: 0.5 },
        selected: { lineWidth: 3, stroke: "#1890ff" },
      },
      interaction: {
        elementSelect: true,
      },
      label: {
        text: (datum: { type: string; value: number }) => {
          return `   ${datum.type} - ${datum.value}%`;
        },
        position: "left" as const,
        style: {
          fontSize: 14,
          fontWeight: 600,
        },
      },
    };




    //---------------------------------------------------------------------------------------------------
   
  


    //Suppiler dashboard

    return (
      <div className="crm-dashboard crm-dashboard--supplier">
        <Title className="crm-dashboard__title" level={3}>
          Packaging Data Quality & PPWR Compliance Readiness KPIs
        </Title>

        <Collapse
          className="crm-dashboard__accordion"
          activeKey={activeAccordionKey === 'core-kpis' ? ['core-kpis'] : []}
          onChange={(keys) => {
            if (keys.length > 0) {
              setActiveAccordionKey('core-kpis');
            } else {
              setActiveAccordionKey('');
            }
          }}
          expandIconPosition="end"
          ghost={false}
          accordion={true}
          items={[
            {
              key: 'core-kpis',
              label: 'Core KPIs',          //----------Core KPI--------------
              children: (
                <>
                  {/* Core KPI Cards */}
                  <Row gutter={[24, 24]} className="crm-dashboard__section">
                    <Col xs={24} sm={12} md={8} lg={8}>
                      <Card className="crm-dashboard__metric-card">
                        <div className="crm-dashboard__metric-content">
                          <div className="crm-dashboard__metric-info">
                            <Text className="crm-dashboard__metric-label">Total Unique SKUs</Text>
                            <Text className="crm-dashboard__metric-value">
                              {analyticsData.totalUniqueSKUs}
                            </Text>
                          </div>
                        </div>
                      </Card>
                    </Col>
                    <Col xs={24} sm={12} md={8} lg={8}>
                      <Card className="crm-dashboard__metric-card">
                        <div className="crm-dashboard__metric-content">
                          <div className="crm-dashboard__metric-info">
                            <Text className="crm-dashboard__metric-label">Total Unique PA(s)</Text>
                            <Text className="crm-dashboard__metric-value">
                              {analyticsData.totalUniquePAs}
                            </Text>
                          </div>
                        </div>
                      </Card>
                    </Col>
                    <Col xs={24} sm={12} md={8} lg={8}>
                      <Card className="crm-dashboard__metric-card">
                        <div className="crm-dashboard__metric-content">
                          <div className="crm-dashboard__metric-info">
                            <Text className="crm-dashboard__metric-label">Total Components</Text>
                            <Text className="crm-dashboard__metric-value">
                              {analyticsData.totalComponents}
                            </Text>
                          </div>
                        </div>
                      </Card>
                    </Col>
                  </Row>

                  {/* Data Completeness Section */}
                  <Row gutter={[24, 24]} className="crm-dashboard__section">
                    <Col span={24}>
                      <Title level={3} className="crm-dashboard__section-title">
                        Data Completeness
                      </Title>
                    </Col>
                    <Col xs={24} md={8}>
                      <Card className="crm-dashboard__completeness-card">
                        <div className="crm-dashboard__completeness-header">
                          <Text className="crm-dashboard__text" >SKUs with Complete Data</Text>
                          <Text className="crm-dashboard__completeness-value">
                            {analyticsData.skusWithCompleteDataPercent}%
                          </Text>
                        </div>

                        <Progress
                          percent={analyticsData.skusWithCompleteDataPercent}
                          status={analyticsData.skusWithCompleteDataPercent === 100 ? "success" : "active"}
                          strokeColor={{
                            "0%": "#108ee9",
                            "100%": "#87d068",
                          }}
                          trailColor="#e0e0e0"
                          showInfo={false}   //  hides the % text
                        />

                        <Text type="secondary" className="crm-dashboard__completeness-detail">
                          {analyticsData.skusWithCompleteData} of {analyticsData.totalUniqueSKUs} SKUs
                        </Text>
                      </Card>
                    </Col>
                    <Col xs={24} md={8}>
                      <Card className="crm-dashboard__completeness-card">
                        <div className="crm-dashboard__completeness-header">
                          <Text className="crm-dashboard__text" >Packaging Assemblies with Complete Data</Text>
                          <Text className="crm-dashboard__completeness-value">
                            {analyticsData.pasWithCompleteDataPercent}%
                          </Text>
                        </div>
                        <Progress
                          percent={analyticsData.pasWithCompleteDataPercent}
                          status={analyticsData.pasWithCompleteDataPercent === 100 ? "success" : "active"}
                          strokeColor={{
                            "0%": "#108ee9",
                            "100%": "#87d068",
                          }}
                          trailColor="#e0e0e0"
                          showInfo={false}   //  hides the % text
                        />
                        <Text type="secondary" className="crm-dashboard__completeness-detail">
                          {analyticsData.pasWithCompleteData} of {analyticsData.totalUniquePAs} PAs
                        </Text>
                      </Card>
                    </Col>
                    <Col xs={24} md={8}>
                      <Card className="crm-dashboard__completeness-card">
                        <div className="crm-dashboard__completeness-header">
                          <Text className="crm-dashboard__text" >Components with Complete Data</Text>
                          <Text className="crm-dashboard__completeness-value">
                            {analyticsData.componentsWithCompleteDataPercent}%
                          </Text>
                        </div>
                        <Progress
                          percent={analyticsData.componentsWithCompleteDataPercent}
                          status={analyticsData.componentsWithCompleteDataPercent === 100 ? "success" : "active"}
                          strokeColor={{
                            "0%": "#108ee9",
                            "100%": "#87d068",
                          }}
                          trailColor="#e0e0e0"
                          showInfo={false}   //  hides the % text
                        />
                        <Text type="secondary" className="crm-dashboard__completeness-detail">
                          {analyticsData.componentsWithCompleteData} of {analyticsData.totalComponents} Components
                        </Text>
                      </Card>
                    </Col>
                  </Row>





  

                  {/* Charts Section */}
                  <Row gutter={[24, 24]} className="crm-dashboard__section">
                    <Col xs={24} lg={12}>
                      <Card
                        title={
                          <span style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                            <ReloadOutlined />
                            Recyclability Grade Distribution
                          </span>

                        }
                        className="crm-dashboard__chart-card"
                      >
                        {
                        recyclabilityData.length > 0 ? (
                          <div className="crm-dashboard__chart-container crm-dashboard__chart-container--pie">
                            <Pie {...recyclabilityConfig} height={330} autoFit={true} />
                          </div>
                        ) : (
                          <div className="crm-dashboard__no-data">
                            <Text type="secondary">No recyclability grade data available</Text>
                          </div>
                        )}
                      </Card>
                    </Col>




                    <Col xs={24} lg={12}>
                      <Card
                        title={
                          <span style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                            <SafetyOutlined /> Safety Compliance
                          </span>
                        }
                        className="crm-dashboard__chart-card"
                      >
                        <Bar {...safetyConfig} height={300} />
                      </Card>
                    </Col>
                  </Row>
                </>
              ),
            },
          ]}
        />




        {/* Packaging Composition & Material Insights Section */}
        <Collapse
          className="crm-dashboard__accordion"
          activeKey={activeAccordionKey === 'packaging-composition' ? ['packaging-composition'] : []}
          onChange={(keys) => {
            if (keys.length > 0) {
              setActiveAccordionKey('packaging-composition');
            } else {
              setActiveAccordionKey('');
            }
          }}
          expandIconPosition="end"
          ghost={false}
          accordion={true}
          items={[
            {                                          //----------packaging----------------
              key: 'packaging-composition',
              label: 'Packaging Composition & Material Insights',
              children: (
                <>
                  {packagingCompositionData && packagingCompositionData.categoryDistribution.length > 0 ? (
                    <>
                      {/* Average Plastic Per SKU Metric */}
                      <Row gutter={[24, 24]} className="crm-dashboard__section">
                        <Col span={24}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">Average g of Plastic Used per SKU</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {packagingCompositionData.averagePlasticPerSKU.toFixed(2)}g
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                      </Row>

                      {/* Sunburst - Plastic Distribution */}
                      <Row gutter={[24, 24]} className="crm-dashboard__section">
                        <Col span={24}>
                          <Card
                            title={
                              <span>
                                Material Distribution by Category
                              </span>
                            }
                            className="crm-dashboard__chart-card"
                          >
                            <div className="crm-dashboard__chart-container crm-dashboard__chart-container--rose">
                              <Rose
                                data={packagingCompositionData.categoryDistribution.map(item => ({
                                  value: item.value,
                                  name: item.name,
                                }))}
                                xField="name"
                                yField=""
                                colorField="name"
                                innerRadius={0}
                                scale={{ x: { padding: 0 } }}
                                axis={false}
                                legend={false}
                                label={{
                                  text: (datum: { name: string; value: number }) => {
                                    const total = packagingCompositionData.categoryDistribution.reduce((acc, item) => acc + item.value, 0);
                                    const percentage = total > 0 ? ((datum.value / total) * 100).toFixed(1) : "0";
                                    return `${datum.name} (${datum.value.toFixed(2)}g - ${percentage}%)`;
                                  },
                                  position: "outside" as const,
                                  style: {
                                    fontSize: 14,
                                    fontWeight: 600,
                                  },
                                  connector: {
                                    style: {
                                      lineWidth: 2,
                                    },
                                  },
                                }}
                                height={500}
                                width={900}
                                tooltip={false}
                              />
                            </div>
                          </Card>
                        </Col>
                      </Row>
                    </>
                  ) : (
                    <div className="crm-dashboard__no-data">
                      <Text type="secondary">No plastic distribution data available</Text>
                    </div>
                  )}
                </>
              ),
            },
          ]}
        />



        {/* Recyclability Performance Section */}
        <Collapse
          className="crm-dashboard__accordion"
          activeKey={activeAccordionKey === 'recyclability-performance' ? ['recyclability-performance'] : []}
          onChange={(keys) => {
            if (keys.length > 0) {
              setActiveAccordionKey('recyclability-performance');
            } else {
              setActiveAccordionKey('');
            }
          }}
          expandIconPosition="end"
          ghost={false}
          accordion={true}
          items={[
            {
              key: 'recyclability-performance',
              label: 'Recyclability Performance',
              children: (
                <>
                  {recyclabilityPerformanceData ? (
                    <>
                      {/* KPIs */}
                      <Row gutter={[24, 24]} className="crm-dashboard__section">
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Recyclable Packaging - Grade A</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {recyclabilityPerformanceData.recyclabilityByGradePercent.A}%
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Recyclable Packaging - Grade B</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {recyclabilityPerformanceData.recyclabilityByGradePercent.B}%
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Recyclable Packaging - Grade C</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {recyclabilityPerformanceData.recyclabilityByGradePercent.C}%
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Recyclable Packaging - Grade D</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {recyclabilityPerformanceData.recyclabilityByGradePercent.D}%
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Components Lacking Recyclability Assessment</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {recyclabilityPerformanceData.componentsLackingRecyclabilityPercent}%
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                      </Row>



                      {/* Distribution of Recyclability Grades by PA */}
                      {recyclabilityPerformanceData.recyclabilityByPA.length > 0 && (
                        <RecyclabilityByPAChart data={recyclabilityPerformanceData.recyclabilityByPA} />
                      )}

                      {/* Recyclability Performance Over Time - Placeholder */}
                      <Row gutter={[24, 24]} className="crm-dashboard__section">
                        <Col span={24}>
                          <Card
                            title={
                              <span>
                                Recyclability Performance Over Time
                              </span>
                            }
                            className="crm-dashboard__chart-card"
                          >
                            <div className="crm-dashboard__no-data">
                              <Text type="secondary">Time-based data will be available after tracking data over multiple periods</Text>
                            </div>
                          </Card>
                        </Col>
                      </Row>
                    </>
                  ) : (
                    <div className="crm-dashboard__no-data">
                      <Text type="secondary">No recyclability performance data available</Text>
                    </div>
                  )}
                </>
              ),
            },
          ]}
        />





        {/* PCR (Post-Consumer Recycled) Content Analysis Section */}
        <Collapse
          className="crm-dashboard__accordion"
          activeKey={activeAccordionKey === 'pcr-content-analysis' ? ['pcr-content-analysis'] : []}
          onChange={(keys) => {
            if (keys.length > 0) {
              setActiveAccordionKey('pcr-content-analysis');
            } else {
              setActiveAccordionKey('');
            }
          }}
          expandIconPosition="end"
          ghost={false}
          accordion={true}
          items={[
            {
              key: 'pcr-content-analysis',
              label: 'PCR (Post-Consumer Recycled) Content Analysis',
              children: (
                <>
                  {pcrContentAnalysisData ? (
                    <>
                      {/* KPIs */}
                      <Row gutter={[24, 24]} className="crm-dashboard__section">
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">Portfolio PCR (Plastic) %</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {pcrContentAnalysisData.portfolioPCRPercent}%
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">Portfolio PCR (&gt;30% Plastic) %</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {pcrContentAnalysisData.portfolioPCRAbove30Percent}%
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% of Packaging with Certified Recycled Content</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {pcrContentAnalysisData.pcrCertificationCompletenessPercent}%
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                      </Row>
                    </>
                  ) : (
                    <div className="crm-dashboard__no-data">
                      <Text type="secondary">No PCR content analysis data available</Text>
                    </div>
                  )}
                </>
              ),
            },
          ]}
        />



        {/* Hazard & Compliance Risk View Section */}
        <Collapse
          className="crm-dashboard__accordion"
          activeKey={activeAccordionKey === 'hazard-compliance' ? ['hazard-compliance'] : []}
          onChange={(keys) => {
            if (keys.length > 0) {
              setActiveAccordionKey('hazard-compliance');
            } else {
              setActiveAccordionKey('');
            }
          }}
          expandIconPosition="end"
          ghost={false}
          accordion={true}
          items={[
            {
              key: 'hazard-compliance',
              label: 'Hazard & Compliance Risk View',
              children: (
                <>
                  {hazardComplianceData ? (
                    <>
                      {/* KPIs */}
                      <Row gutter={[24, 24]} className="crm-dashboard__section">
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">SVHC Presence – Count of Components Flagged</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {hazardComplianceData.svhcPresencePercent}%
                                </Text>
                                <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px' }}>
                                  {hazardComplianceData.svhcPresenceCount} of {hazardComplianceData.totalComponents} components
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">PFAS Concern – Portfolio % Impacted</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {hazardComplianceData.pfasConcernPercent}%
                                </Text>
                                <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px' }}>
                                  {hazardComplianceData.pfasConcernCount} of {hazardComplianceData.totalComponents} components
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={8}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">Restricted Metals – % Components Affected</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {hazardComplianceData.restrictedMetalPresencePercent}%
                                </Text>
                                <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px' }}>
                                  {hazardComplianceData.restrictedMetalPresenceCount} of {hazardComplianceData.totalComponents} components
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                      </Row>

                      {/* UN Certification Distribution */}
                      <Row gutter={[24, 24]} className="crm-dashboard__section">
                        <Col xs={24} lg={12}>
                          <Card
                            title={
                              <span>
                                UN Certification (Yes/No) Distribution
                              </span>
                            }
                            className="crm-dashboard__chart-card"
                          >
                            {hazardComplianceData.unCertifiedDistribution.Yes > 0 || hazardComplianceData.unCertifiedDistribution.No > 0 ? (
                              <div className="crm-dashboard__chart-container crm-dashboard__chart-container--pie">
                                <Pie
                                  data={[
                                    { type: 'Yes', value: hazardComplianceData.unCertifiedDistribution.Yes },
                                    { type: 'No', value: hazardComplianceData.unCertifiedDistribution.No },
                                  ]}
                                  angleField="value"
                                  colorField="type"
                                  radius={0.7}
                                  innerRadius={0.5}
                                  label={{
                                    text: (datum: { type: string; value: number }) => {
                                      const total = hazardComplianceData.unCertifiedDistribution.Yes + hazardComplianceData.unCertifiedDistribution.No;
                                      const percentage = total > 0 ? ((datum.value / total) * 100).toFixed(1) : "0";
                                      return `${datum.type} (${datum.value} - ${percentage}%)`;
                                    },
                                    position: "outside" as const,
                                    style: {
                                      fontSize: 14,
                                      fontWeight: 600,
                                    },
                                  }}
                                  legend={false}
                                  tooltip={false}
                                  color={['#52c41a', '#ff4d4f']}
                                  height={330}
                                  autoFit={true}
                                />
                              </div>
                            ) : (
                              <div className="crm-dashboard__no-data">
                                <Text type="secondary">No UN certification data available</Text>
                              </div>
                            )}
                          </Card>
                        </Col>
                      </Row>

                      {/* Risk Heatmap */}
                      {hazardComplianceData.riskHeatmap.length > 0 && (
                        <Row gutter={[24, 24]} className="crm-dashboard__section">
                          <Col span={24}>
                            <Card
                              title={
                                <span>
                                  Risk Heatmap – Component vs Hazard Flags
                                </span>
                              }
                              className="crm-dashboard__chart-card"
                            >
                              <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                  <thead>
                                    <tr style={{ backgroundColor: '#f5f5f5', borderBottom: '2px solid #d9d9d9' }}>
                                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, borderRight: '1px solid #d9d9d9' }}>Component</th>
                                      <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, borderRight: '1px solid #d9d9d9' }}>SVHC</th>
                                      <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, borderRight: '1px solid #d9d9d9' }}>PFAS</th>
                                      <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, borderRight: '1px solid #d9d9d9' }}>UN Certified</th>
                                      <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, borderRight: '1px solid #d9d9d9' }}>Restricted Metal</th>
                                      <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600 }}>Total Flags</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {hazardComplianceData.riskHeatmap.map((item, index) => (
                                      <tr key={index} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                        <td style={{ padding: '12px', borderRight: '1px solid #f0f0f0' }}>{item.component}</td>
                                        <td style={{ padding: '12px', textAlign: 'center', borderRight: '1px solid #f0f0f0', backgroundColor: item.svhc > 0 ? '#fff1f0' : 'transparent' }}>
                                          {item.svhc > 0 ? item.svhc : '-'}
                                        </td>
                                        <td style={{ padding: '12px', textAlign: 'center', borderRight: '1px solid #f0f0f0', backgroundColor: item.pfas > 0 ? '#fff1f0' : 'transparent' }}>
                                          {item.pfas > 0 ? item.pfas : '-'}
                                        </td>
                                        <td style={{ padding: '12px', textAlign: 'center', borderRight: '1px solid #f0f0f0', backgroundColor: item.unCertified > 0 ? '#fff1f0' : 'transparent' }}>
                                          {item.unCertified > 0 ? item.unCertified : '-'}
                                        </td>
                                        <td style={{ padding: '12px', textAlign: 'center', borderRight: '1px solid #f0f0f0', backgroundColor: item.restrictedMetal > 0 ? '#fff1f0' : 'transparent' }}>
                                          {item.restrictedMetal > 0 ? item.restrictedMetal : '-'}
                                        </td>
                                        <td style={{ padding: '12px', textAlign: 'center', fontWeight: item.totalFlags > 0 ? 600 : 400, backgroundColor: item.totalFlags > 0 ? '#fff7e6' : 'transparent' }}>
                                          {item.totalFlags}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </Card>
                          </Col>
                        </Row>
                      )}
                    </>
                  ) : (
                    <div className="crm-dashboard__no-data">
                      <Text type="secondary">No hazard compliance data available</Text>
                    </div>
                  )}
                </>
              ),
            },
          ]}
        />

        {/* Packaging Reuse & Circularity Section */}
        {/* <Collapse
          className="crm-dashboard__accordion"
          activeKey={activeAccordionKey === 'packaging-reuse-circularity' ? ['packaging-reuse-circularity'] : []}
          onChange={(keys) => {
            if (keys.length > 0) {
              setActiveAccordionKey('packaging-reuse-circularity');
            } else {
              setActiveAccordionKey('');
            }
          }}
          expandIconPosition="start"
          ghost={false}
          accordion={true}
          items={[
            {
              key: 'packaging-reuse-circularity',
              label: 'Packaging Reuse & Circularity',
              children: (
                <>
                  {packagingReuseCircularityData ? (
                    <>
                      <Row gutter={[24, 24]} className="crm-dashboard__section">
                        <Col xs={24} md={12} lg={6}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Reusable Packaging</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {packagingReuseCircularityData.reusablePackagingPercent}%
                                </Text>
                                <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px' }}>
                                  {packagingReuseCircularityData.reusablePackagingCount} of {packagingReuseCircularityData.totalUniqueSKUs} SKUs
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={12} lg={6}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Reusable vs Reused Packaging</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {packagingReuseCircularityData.reusableVsReusedPercent}%
                                </Text>
                                <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px' }}>
                                  {packagingReuseCircularityData.reusableVsReusedCount} of {packagingReuseCircularityData.reusablePackagingCount} reusable SKUs
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={12} lg={6}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Refillable Packaging</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {packagingReuseCircularityData.refillablePackagingPercent}%
                                </Text>
                                <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px' }}>
                                  {packagingReuseCircularityData.refillablePackagingCount} of {packagingReuseCircularityData.totalUniqueSKUs} SKUs
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                        <Col xs={24} md={12} lg={6}>
                          <Card className="crm-dashboard__metric-card">
                            <div className="crm-dashboard__metric-content">
                              <div className="crm-dashboard__metric-info">
                                <Text className="crm-dashboard__metric-label">% Packaging Participating in a Reuse System</Text>
                                <Text className="crm-dashboard__metric-value">
                                  {packagingReuseCircularityData.reuseSystemParticipationPercent}%
                                </Text>
                                <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px' }}>
                                  {packagingReuseCircularityData.reuseSystemParticipationCount} of {packagingReuseCircularityData.totalUniqueSKUs} SKUs
                                </Text>
                              </div>
                            </div>
                          </Card>
                        </Col>
                      </Row>
                    </>
                  ) : (
                    <div className="crm-dashboard__no-data">
                      <Text type="secondary">No packaging reuse circularity data available</Text>
                    </div>
                  )}
                </>
              ),
            },
          ]}
        /> */}
      </div>
    );
  }
 


  // Admin dashboard (unchanged)
  const packagingData = [
    {
      label: "Analytics of Data Upload Frequency",
      value:
        "Insights on how frequently data is uploaded by suppliers and end-users.",
    },
    {
      label: "Analytics of Changes in Data",
      value: "Track how often data values are modified and by whom.",
    },
    {
      label: "Analytics of Material Type Used",
      value: "Breakdown of materials used across SKUs and suppliers.",
    },
  ];

  return (
    <div className="crm-dashboard crm-dashboard--admin">
      <Title className="crm-dashboard__title" level={3}>
        Dashboard
      </Title>
      <Row gutter={[24, 24]} className="crm-dashboard__grid">
        {packagingData.map((item) => (
          <Col
            key={item.label} 
            xs={24}
            sm={12}
            md={8}
            lg={8}
            className="crm-dashboard__grid-col"
          >
            <Card className="crm-dashboard__card crm-dashboard__card--detail">
              <Text className="crm-dashboard__card-heading">{item.label}</Text>
              <Text className="crm-dashboard__card-text">{item.value}</Text>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};
