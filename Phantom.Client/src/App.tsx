import { Routes, Route, Navigate } from "react-router-dom";

import MainLayout from "./layout/MainLayout";
import ProtectedRoute from "@/components/routes/ProtectedRoute";
import routes from "@/routes/index";

import NotFound404 from "@/pages/404";
import Unauthorized from "@/pages/Unauthorized.tsx";
import type { RouteType } from "./routes";
import Login from "@/pages/Login";
// import { ConfigProvider, theme } from "antd";
// import SessionExpiredConfirmDialog from "./components/SessionExpiredModal";
// import Toast from "./components/Toast";

const user = {
  name: "Mark",
  role: "HR",
};

// const user = "";

export default function App() {
  return (
    <div className="bg-[#F9FAFB] dark:bg-transparent">
      <Routes>
        <Route element={<MainLayout />}>
          {routes.map((route: RouteType) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                <ProtectedRoute user={user} allowedRoles={route.roles}>
                  {route.element}
                </ProtectedRoute>
              }
            />
          ))}

          {/* Catch all unknown routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/404" element={<NotFound404 />} />
          <Route path="/Unauthorized" element={<Unauthorized />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Route>
      </Routes>
    </div>
    // <ConfigProvider
    //   theme={{
    //     algorithm: themeMode === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
    //   }}
    // >
    //   <Routes>
    //     <Route element={<MainLayout />}>
    //       {routes.map((route: RouteType) => (
    //         <Route
    //           key={route.path}
    //           path={route.path}
    //           element={
    //             <ProtectedRoute user={user} allowedRoles={route.roles}>
    //               {route.element}
    //             </ProtectedRoute>
    //           }
    //         />
    //       ))}

    //       {/* Catch all unknown routes */}
    //       <Route path="/login" element={<Login />} />
    //       <Route path="/404" element={<NotFound404 />} />
    //       <Route path="/Unauthorized" element={<Unauthorized />} />
    //       <Route path="*" element={<Navigate to="/404" replace />} />
    //     </Route>
    //   </Routes>
    //   <SessionExpiredModal />
    //   <Toast />
    // </ConfigProvider>
  );
}
