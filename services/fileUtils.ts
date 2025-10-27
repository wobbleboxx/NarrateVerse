
export const exportJsonToFile = (jsonData: any, fileName: string): void => {
  try {
    const jsonString = JSON.stringify(jsonData, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Error exporting JSON to file:", error);
    alert("Error exporting file. See console for details.");
  }
};

export const importJsonFromFile = <T,>(file: File): Promise<T> => {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file selected."));
      return;
    }
    if (file.type !== "application/json") {
      reject(new Error("Invalid file type. Please select a JSON file."));
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const result = event.target?.result as string;
        const jsonData = JSON.parse(result) as T;
        resolve(jsonData);
      } catch (error) {
        console.error("Error parsing JSON from file:", error);
        reject(new Error("Error parsing JSON file. Make sure it's valid JSON."));
      }
    };
    reader.onerror = (error) => {
      console.error("Error reading file:", error);
      reject(new Error("Error reading file."));
    };
    reader.readAsText(file);
  });
};
