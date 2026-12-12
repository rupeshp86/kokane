export type RbacYesNo = "Yes" | "No";

export type RbacRolePermission = {
  create: RbacYesNo | string;
  read: RbacYesNo | string;
  update: RbacYesNo | string;
  delete: RbacYesNo | string;
  // Optional backward compatibility fields
  view?: string;
  edit?: string;
  del?: string;
  approve?: string;
};

export type RbacRoleKey = "managing_advocate" | "senior_associate" | "junior_associate" | "paralegal" | "accounts";

export type RbacMatrixItem = {
  id: string;
  module: string;
  description?: string;
  permissions: {
    managing_advocate: RbacRolePermission;
    senior_associate: RbacRolePermission;
    junior_associate: RbacRolePermission;
    paralegal?: RbacRolePermission;
    accounts?: RbacRolePermission;
    associate?: RbacRolePermission;
  };
};
