import type { RouteObject } from "react-router";
import App from "./App";
import Home from "./pages/Home";
import Simulator from "./pages/Simulator";
import Staff from "./pages/Staff";
import { Privacy, Terms } from "./pages/Legal";

export const routes: RouteObject[] = [
  { path: "/terms", element: <Terms /> },
  { path: "/privacy", element: <Privacy /> },
  {
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: "/simulator", element: <Simulator /> },
      { path: "/staff", element: <Staff /> },
      { path: "*", element: <Home /> },
    ],
  },
];
