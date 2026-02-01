import { Typography, Tabs } from "antd";
import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import SingleSKU from "./singleSKU";
import MultipleSKU from "./multipleSKU";
import DownloadFullExtract from "./downloadFullExtract";
import { UploadsDataProvider } from "./common/UploadsDataContext.tsx";
import { useFetchUserUploads } from "./common/useFetchUserUploads";
import "./index.scss";

const { Title } = Typography;

const SearchDownloadContent: React.FC = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<string>("single");

  // Fetch user uploads once at parent level (shared across all tabs)
  useFetchUserUploads();

  // Determine which tab to show based on query parameter
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const searchString = searchParams.get('string');
    
    if (searchString) {
      // Clean the string (remove trailing comma) and check if it's actually multiple SKUs
      const cleanedString = searchString.trim().replace(/,$/, ''); // Remove trailing comma
      const skuList = cleanedString.split(',').map(s => s.trim()).filter(s => s.length > 0);
      
      // Multiple SKU: more than one SKU after cleaning, Single SKU: one or zero SKUs
      const isMultipleSKU = skuList.length > 1;
      setActiveTab(isMultipleSKU ? 'multiple' : 'single');
    }
  }, [location.search]);

  return (
    <div className="crm-search-download-file">
      <Title className="crm-search-download-file__main-title" level={3}>
        Find Packaging Data
      </Title> 
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: "single",
            label: "Search Single SKU",
            children: <SingleSKU />,
          },
          {
            key: "multiple",
            label: "Search Multiple SKUs",
            children: <MultipleSKU />,
          },
          {
            key: "download-extract",
            label: "Download Full Extract",
            children: <DownloadFullExtract />,
          },
        ]}
        className="crm-search-download-file__tabs"
      />
    </div>
  );
};

const SearchDownload: React.FC = () => {
  return (
    <UploadsDataProvider>
      <SearchDownloadContent />
    </UploadsDataProvider>
  );
};

export default SearchDownload;
