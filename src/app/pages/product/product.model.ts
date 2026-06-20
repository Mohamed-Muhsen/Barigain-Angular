export interface Product {
  id: number;
  name: string;
  price: number;
  image: string;       // 👈 مهم جداً
  quantity?: number;  
  description?: string;
  productType?: string;
  productSize?: string;
  stock?: number;
isOffer?: boolean;
status?: 'Available' | 'OutOfStock' | 'Soon';}
