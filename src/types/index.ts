export interface Room {
  id: string;
  roomNumber: string;
  floor: string;
  type: 'Fan' | 'Air Conditioned';
  rentAmount: number;
  status: 'Available' | 'Occupied' | 'Maintenance';
}

export interface Tenant {
  id: string;
  name: string;
  phone: string;
  roomId: string; // Foreign key to Room
  joinDate: string;
  status: 'Active' | 'Inactive';
}

export interface Bill {
  id: string;
  roomId: string;
  tenantId: string;
  month: number;
  year: number;
  rentAmount: number;
  electricityCurrent: number;
  electricityPrevious: number;
  waterCurrent: number;
  waterPrevious: number;
  electricityRate: number;
  waterRate: number;
  baseWaterFee: number;
  totalAmount: number;
  status: 'Unpaid' | 'Paid';
  createdAt: any; // Firestore Timestamp
  paidAt?: any; // Firestore Timestamp
}

export interface Settings {
  electricityRate: number;
  waterRate: number;
  baseWaterFee: number;
}
