import { createContext } from "react";
import type { AuthContextType } from "../models/AuthContextModels";

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);
