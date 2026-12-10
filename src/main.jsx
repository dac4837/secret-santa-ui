import React from 'react';
import ReactDOM from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/js/dist/tab';
import './index.css';
import Elf from "./pages/elf";
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router";

const BASE_PATH = "santa"


const router = createBrowserRouter([
  {
    path: `${BASE_PATH}/:elfId`,
    element: <Elf />,

  },
]);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>    <RouterProvider router={router} />
  </React.StrictMode>
);
