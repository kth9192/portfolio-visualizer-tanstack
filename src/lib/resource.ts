export const DEFAULT_TICKERS = ["VOO", "QQQ", "VTI", "BND", "VXUS"];

export const BENCHMARK_TICKERS = ["VTI", "QQQ"];

  export const twColor = (color: string) => {
    const colors = {
      "blue-600": "#2563eb",    
      "green-500": "#10b981",   
      "red-500": "#ef4444",     
      "purple-500": "#8b5cf6",  
      "yellow-500": "#eab308",  
      "orange-500": "#f97316",  
      "indigo-500": "#6366f1",  
      "pink-500": "#ec4899",    
      "teal-500": "#14b8a6",    
      "gray-500": "#6b7280",    
      "sky-600": "#0284c7",
      "orange-600": "#ea580c",
      "purple-700": "#6d28d9",
      "cyan-700": "#0e7490",
      "amber-700": "#b45309",
      "pink-700": "#be185d",
    };
    return colors[color as keyof typeof colors] || "#000000";
  };