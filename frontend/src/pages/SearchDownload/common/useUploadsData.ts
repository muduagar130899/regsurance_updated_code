import { useContext } from "react";
import { UploadsDataContext } from "./UploadsDataContext";

export const useUploadsData = () => {
  const context = useContext(UploadsDataContext);
  if (!context) {
    throw new Error("useUploadsData must be used within UploadsDataProvider");
  }
  return context;
};
