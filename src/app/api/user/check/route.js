import { supabase } from "@/db/supabase";

export async function POST(request) {
  try {
    const { email, name } = await request.json();

    if (!email) {
      return Response.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // 1. Check if user already exists
    const { data: users, error: selectError } = await supabase
      .from("Users")
      .select("*")
      .eq("email", email);

    if (selectError) {
      console.error("Error checking user:", selectError);
      return Response.json(
        { error: "Database error while checking user" },
        { status: 500 }
      );
    }

    // 2. If user exists, return the existing user
    if (users && users.length > 0) {
      return Response.json({
        user: users[0],
        message: "User found"
      });
    }

    // 3. If user doesn't exist, create new user
    const { data: newUsers, error: insertError } = await supabase
      .from("Users")
      .insert([{ name, email }])
      .select();

    if (insertError) {
      console.error("Error inserting user:", insertError);
      return Response.json(
        { error: "Database error while creating user" },
        { status: 500 }
      );
    }

    return Response.json({
      user: newUsers[0],
      message: "User created successfully"
    });

  } catch (error) {
    console.error("API Error:", error);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}