"use client";

import { useUser } from "./user-provider";

/** Small pieces so server pages can show the signed in user. */
export const UserName = () => <>{useUser().user.name}</>;
export const UserFirstName = () => <>{useUser().user.first}</>;
export const UserInitials = () => <>{useUser().user.initials}</>;
