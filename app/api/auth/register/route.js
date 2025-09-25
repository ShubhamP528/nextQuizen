import connectDB from "@/lib/db";
import User from "@/models/User";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function POST(req) {
  await connectDB();

  const { name, email, password } = await req.json();

  if (!name || !email || !password) {
    return NextResponse.json(
      { error: "Please fill all fields" },
      { status: 400 }
    );
  }

  const userExists = await User.findOne({ email });

  if (userExists) {
    return NextResponse.json({ error: "User already exists" }, { status: 400 });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  if (user) {
    // Generate JWT token for automatic login
    const token = jwt.sign(
      {
        id: user._id,
        username: user.name,
        email: user.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );

    return NextResponse.json(
      {
        _id: user._id,
        name: user.name,
        email: user.email,
        token: token,
      },
      { status: 201 }
    );
  } else {
    return NextResponse.json({ error: "Invalid user data" }, { status: 400 });
  }
}
