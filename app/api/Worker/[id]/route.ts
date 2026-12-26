import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role === "farmer") return NextResponse.json({ success: false, message: "Staff access required." }, { status: 403 });

    const { id } = await params;

    const Worker = await pool.query(
      `DELETE FROM workers WHERE worker_id = $1 RETURNING *`,
      [id]
    );

    const deletedWorker = Worker.rows[0]

    if (!deletedWorker) {
      return NextResponse.json(
        {
          success: false,
          message: "Worker not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Worker deleted successfully",
      data: deletedWorker,
    });
  } catch (error) {
    console.error("DELETE /api/Worker/[id] error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete Worker",
      },
      { status: 500 }
    );
  }
}
