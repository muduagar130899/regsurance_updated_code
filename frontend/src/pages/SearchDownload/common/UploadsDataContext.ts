import { createContext } from "react";
import type { ViewType } from "./types";

export interface UploadData {
  _id: string;
  singleSKUSelectedColumns?: string[] | null;
  multipleSKUSelectedColumns?: string[] | null;
  downloadExtractColumns?: string[] | null;
}

export interface UploadsDataContextType {
  uploadsData: UploadData[];
  setUploadsData: React.Dispatch<React.SetStateAction<UploadData[]>>;
  updateUploadView: (uploadId: string, selectedView: string[], viewType: ViewType) => void;
  allSKUs: string[];
  setAllSKUs: React.Dispatch<React.SetStateAction<string[]>>;
}

export const UploadsDataContext = createContext<UploadsDataContextType | undefined>(undefined);
