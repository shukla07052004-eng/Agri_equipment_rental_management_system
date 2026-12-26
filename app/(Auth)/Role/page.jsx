"use client"
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SelectRolePage() {
    const router = useRouter();
    const [role, setRole] = useState("");

    function handleContinue() {
        if (!role) return;

        fetch(`/api/auth/register?role=${role}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(role),
        });

        router.push(`/sign-up`);
    }

    const roles = [
        {
            id: "farmer",
            icon: "🌾",
            title: "Farmer",
            description: "Rent equipment and manage your fields.",
        },
        {
            id: "owner",
            icon: "🚜",
            title: "Equipment Owner",
            description: "List equipment and manage rental bookings.",
        },
        {
            id: "worker",
            icon: "👷",
            title: "Worker",
            description: "Manage assigned equipment jobs.",
        },
    ];

    return (
        <div className="min-h-screen bg-[#f5f7f2] flex items-center justify-center px-4 py-10">

            <div className="w-full max-w-2xl">

                {/* Header */}
                <div className="text-center mb-10">
                    <div className="text-4xl mb-3">🌱</div>

                    <h1 className="text-3xl font-bold text-gray-900">
                        Welcome to Dharti
                    </h1>

                    <p className="text-gray-500 mt-3">
                        First, tell us how you want to use Dharti.
                    </p>
                </div>

                {/* Role Selection */}
                <div className="space-y-4">

                    {roles.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => setRole(item.id)}
                            className={`w-full text-left p-6 rounded-2xl border-2 transition-all
                            ${role === item.id
                                    ? "border-green-600 bg-green-50 shadow-md"
                                    : "border-gray-200 bg-white hover:border-green-400"
                                }`}
                        >
                            <div className="flex items-center gap-5">

                                <div className="text-4xl bg-gray-100 rounded-xl p-4">
                                    {item.icon}
                                </div>

                                <div className="flex-1">
                                    <h2 className="text-lg font-semibold text-gray-900">
                                        {item.title}
                                    </h2>

                                    <p className="text-sm text-gray-500 mt-2">
                                        {item.description}
                                    </p>
                                </div>

                                <div
                                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center
                                ${role === item.id
                                            ? "border-green-600 bg-green-600"
                                            : "border-gray-300"
                                        }`}
                                >
                                    {role === item.id && (
                                        <span className="text-white text-sm">✓</span>
                                    )}
                                </div>

                            </div>
                        </button>
                    ))}

                </div>

                {/* Continue */}
                <button
                    onClick={handleContinue}
                    disabled={!role}
                    className="w-full mt-8 py-4 rounded-xl font-semibold text-white
            bg-green-700 hover:bg-green-800 transition
            disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                    Continue to Signup →
                </button>

                <p className="text-center text-sm text-gray-500 mt-6">
                    Already have an account?{" "}
                    <a href="/login" className="text-green-700 font-semibold">
                        Login
                    </a>
                </p>

            </div>
        </div>
    );
}
