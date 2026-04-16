export {};

declare global {
  namespace Express {
    interface Request {
      token: string;
      device: any;
      io: any;
    }
  }
}
