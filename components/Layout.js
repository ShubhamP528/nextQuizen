"use client";

import Navbar from "./Navbar";
import { usePathname } from "next/navigation";

const Layout = ({ children }) => {
  const pathname = usePathname();
  const isFullWidthPage =
    pathname === "/" ||
    pathname === "/quizzes" ||
    pathname === "/quiz/create" ||
    pathname === "/profile" ||
    pathname === "/login" ||
    pathname === "/register" ||
    (pathname.startsWith("/quiz/") && !pathname.includes("/edit/"));

  return (
    <>
      <Navbar />
      <main>{children}</main>
    </>
  );
};

export default Layout;
