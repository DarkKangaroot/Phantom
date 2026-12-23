import Home from "@/pages/Home";
import Sample from "@/pages/Sample";
import About from "@/pages/About";
import Settings from "@/pages/Settings";

export type RouteType = {
    path: string
    element: React.ReactNode
    roles: string[]
}

export default [
    {
        path: "/",
        element: <Home />,
        roles: ["Admin", "HR", "Employee"],
    },
    {
        path: "/sample",
        element: <Sample />,
        roles: ["Admin", "HR", "Employee"],
    },
    {
        path: "/about",
        element: <About />,
        roles: ["Admin", "HR", "Employee"],
    },
    {
        path: "/settings",
        element: <Settings />,
        roles: ["Admin"],
    },
    
] as RouteType[];