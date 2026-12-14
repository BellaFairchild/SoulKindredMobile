import { Redirect } from "expo-router";
export default function Burn() { return <Redirect href={{ pathname: "/tools", params: { tab: "burn" } }} />; }
