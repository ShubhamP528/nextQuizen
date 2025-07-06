import connectDB from "@/lib/db";
import User from "@/models/User";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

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
    return NextResponse.json(
      {
        _id: user._id,
        name: user.name,
        email: user.email,
      },
      { status: 201 }
    );
  } else {
    return NextResponse.json({ error: "Invalid user data" }, { status: 400 });
  }
}
