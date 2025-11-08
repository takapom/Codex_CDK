import React from "react";
import ReactDOM from "react-dom/client";
import App from "@generated/App";

const mount = document.getElementById("root");

if (!mount) {
    throw new Error("Failed to find #root element for React app");
}

ReactDOM.createRoot(mount).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
