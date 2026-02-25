import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { sendResponse } from '../utils/response';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

export const signup = async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(password)) {
    return sendResponse(res, 400, false, "Weak password", null, ["Password must be 8+ chars, include upper, lower, number, and special char"]);
  }
  const nameRegex = /^[A-Za-z\s]+$/;
  if (!nameRegex.test(name)) {
    return sendResponse(res, 400, false, "Invalid name", null, ["Name must contain only alphabets and spaces"]);
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role: role.toLowerCase() }
    });
    
    return sendResponse(res, 201, true, "User created successfully", { id: user.id, email: user.email });
  } catch (error: any) {
    if (error.code === 'P2002') { 
      return sendResponse(res, 409, false, "Conflict", null, ["Email already exists"]);
    }
    return sendResponse(res, 500, false, "Internal Server Error", null, [error.message]);
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return sendResponse(res, 401, false, "Invalid credentials", null, ["Invalid email or password"]);
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
  return sendResponse(res, 200, true, "Login successful", { token });
};