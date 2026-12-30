import { Outlet, useParams } from "react-router";
import { DefaultProfile } from "../DefaultProfile/DefaultProfile.jsx";
import { Popeye } from "../Popeye/Popeye.jsx";
import { Spinach } from "../Spinach/Spinach.jsx";

export function Profile() {
  const { name } = useParams();

  return (
    <div>
      <h1>Hello from profile page!</h1>
      <p>So, how are you?</p>
      <hr />
      <h2>The profile visited is here:</h2>
      {name === "popeye" ? (
        <Popeye />
      ) : name === "spinach" ? (
        <Spinach />
      ) : (
        <DefaultProfile />
      )}
      <Outlet />
    </div>
  );
}
