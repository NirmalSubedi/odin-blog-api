import { App } from "./components/App/App.jsx";
import { ErrorPage } from "./components/ErrorPage/ErrorPage.jsx";
import { Profile } from "./components/Profile/Profile.jsx";

export const routes = [
  {
    path: "/",
    element: <App />,
    errorElement: <ErrorPage />,
  },
  {
    path: "/profile/:name",
    element: <Profile />,
  },
];
