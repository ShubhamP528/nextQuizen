import connectDB from "@/lib/db";
import User from "@/models/User";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function POST(req) {
  await connectDB();

  const { email, password } = await req.json();

  if (!email || !password) {
    return NextResponse.json(
      { error: "Please fill all fields" },
      { status: 400 }
    );
  }

  const user = await User.findOne({ email });

  if (user && (await bcrypt.compare(password, user.password))) {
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
        token,
      },
      { status: 200 }
    );
  } else {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }
}
