import type { RequestHandler } from "express";

type UserRole = "user" | "admin";

const authorizeRoles = (...allowedRoles: UserRole[]): RequestHandler => {
  return (_req, res, next) => {
    const auth = res.locals.auth as
      | { userId: string; role: UserRole }
      | undefined;

    if (!auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(auth.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
      });
      return;
    }

    next();
  };
};

export default authorizeRoles;