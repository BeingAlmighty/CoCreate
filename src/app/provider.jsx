"use client";

import { useUser } from "@clerk/nextjs";
import React, { useEffect, useState } from "react";
import { UserDetailContext } from "@/context/UserDetailContext";

function Provider({ children }) {
  const { user, isLoaded } = useUser();
  const [userDetail, setUserDetail] = useState();

  useEffect(() => {
    // Simplify: just use Clerk user data directly when available
    if (isLoaded && user) {
      setUserDetail({
        id: user.id,
        email: user.primaryEmailAddress?.emailAddress,
        name: user.fullName || `${user.firstName} ${user.lastName}`,
        firstName: user.firstName,
        lastName: user.lastName,
        imageUrl: user.imageUrl,
        isLoaded: true
      });
    } else if (isLoaded && !user) {
      setUserDetail(null);
    }
  }, [user, isLoaded]);

  return (
    <UserDetailContext.Provider value={{ userDetail, setUserDetail }}>
      <div className="w-full">{children}</div>
    </UserDetailContext.Provider>
  );
}

export default Provider;
