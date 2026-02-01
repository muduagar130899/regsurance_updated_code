export const formatDateTime = (value: string): string => {
    if (!value) {
      return "-";
    }
  
    const parsedDate = new Date(value);
    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }
  
    const day = parsedDate.getDate().toString().padStart(2, "0");
    const month = parsedDate.toLocaleString("en-US", { month: "short" });
    const year = parsedDate.getFullYear().toString();
    const hours = parsedDate.getHours().toString().padStart(2, "0");
    const minutes = parsedDate.getMinutes().toString().padStart(2, "0");
  
    return `${day} ${month} ${year} @ ${hours}:${minutes}`;
};
