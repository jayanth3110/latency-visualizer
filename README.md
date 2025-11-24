# 🌐 Latency Topology Visualizer

A high-performance Next.js application that visualizes cryptocurrency exchange infrastructure in 3D. It features a realistic interactive globe, real-time latency telemetry simulation, and a professional sci-fi dashboard interface.

![Project Status](https://img.shields.io/badge/Status-Complete-success)
![Tech](https://img.shields.io/badge/Built%20With-Next.js%20%7C%20Three.js%20%7C%20Tailwind-blue)

## 🚀 Key Features

* **Photorealistic 3D Globe:** Built with Three.js, featuring NASA "Blue Marble" textures, bump mapping for terrain depth, and a dynamic rotating cloud layer.
* **Real-Time Telemetry:** Simulates active network connections between major Crypto Exchanges (Binance, Coinbase, Kraken) and Cloud Regions (AWS, GCP, Azure).
* **Smart Routing Visualization:**
    * **Curved Geodesic Lines:** Accurately renders the shortest path between coordinates.
    * **Traffic Flow:** Animated data packets travel along the lines; speed increases for critical latency links.
* **Interactive Filtering:** Users can filter the view by Cloud Provider (AWS, Azure, GCP) or toggle Co-Location regions on/off.
* **Data Visualization:**
    * **Live Dashboard:** Real-time scrolling list of active connection statuses (ms).
    * **Global History:** An animated area chart showing network latency trends over time.
* **Sci-Fi UI:** Implements a "Glassmorphism" aesthetic with frosted glass panels, glowing gradients, and futuristic typography (Orbitron).

## 🛠️ Tech Stack

* **Framework:** Next.js 14 (App Router)
* **Language:** TypeScript
* **3D Engine:** React Three Fiber (@react-three/fiber, @react-three/drei)
* **Styling:** Tailwind CSS (v3)
* **Charts:** Recharts
* **Icons:** Lucide React
* **Fonts:** Google Fonts (Orbitron, Inter)

## 📦 Installation & Setup

Follow these steps to run the project locally:

1.  **Prerequisites:** Ensure you have Node.js installed (v18 or higher recommended).

2.  **Install Dependencies:**
    ```bash
    npm install
    ```
    *> **Note:** This project is configured for Tailwind CSS v3. Do not force an update to v4 to ensure style compatibility.*

3.  **Run Development Server:**
    ```bash
    npm run dev
    ```

4.  **Access the App:**
    Open [http://localhost:3000](http://localhost:3000) in your browser.

## ⚠️ Assumptions & Design Decisions

* **Data Simulation:** As per the assignment guidelines allowing for unpaid services, the latency data is **simulated**. The application generates realistic "jitter" based on geographic distance to demonstrate the visualization capabilities without requiring a paid Cloudflare/Pingdom API key.
* **Texture Loading:** High-resolution earth textures are loaded from stable GitHub raw content (Three.js repository) to ensure reliability without CORS issues.
* **Performance:** The 3D scene uses `useLayoutEffect` for geometry calculations to ensure lines appear immediately without hydration mismatch errors.

## 📂 Project Structure

* `src/components/GlobeScene.tsx`: The core 3D logic, Earth rendering, and animated lines.
* `src/app/page.tsx`: The main UI layout, HUD overlays, Filters, and Data state management.
* `src/utils/data.ts`: Mock data definitions for Exchange/Region coordinates.

---

*Assignment submission for Latency Topology Visualizer.*