import { update_cart_payment_type_service } from "@/app/pages/services/cart-service";
import { get_cart_by_id_thunk } from "@/app/redux/cart-thunk";
import store from "@/app/store/store";
import Modal from "@/Components/Modal";
import VerifyPinModal from "@/app/_components/verify-pin-modal";
import { PencilIcon } from "@heroicons/react/24/outline";
import { message, Tooltip } from "antd";
import React, { useEffect, useState } from "react";

const PAYMENT_TYPES = [
    { value: "Cash", label: "Cash" },
    { value: "E-Wallet", label: "E-Wallet (Gcash, PayMaya, etc)" },
    { value: "Bank Transfer", label: "Bank Transfer" },
    { value: "Credit/Debit Card", label: "Credit/Debit Card" },
];

export default function UpdatePaymentTypeSection({ data }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [pinOpen, setPinOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [paymentType, setPaymentType] = useState("");

    const cart_id = window.location.pathname.split("/")[3];

    useEffect(() => {
        setPaymentType(data?.payment_type || "");
    }, [data]);

    const submit = async (e) => {
        e.preventDefault();
        if (!paymentType) return;
        setLoading(true);
        try {
            await update_cart_payment_type_service({
                id: data?.id,
                payment_type: paymentType,
            });
            await store.dispatch(get_cart_by_id_thunk(cart_id));
            message.success("Updated Successfully!");
            setIsModalOpen(false);
        } catch (error) {
            console.error(error);
            message.error("Failed to update payment type.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Tooltip title="Edit Payment Type">
                <button
                    className="text-blue-500 font-bold"
                    type="button"
                    onClick={() => setPinOpen(true)}
                >
                    <PencilIcon className="h-4 w-4 mb-1 inline-block" />
                </button>
            </Tooltip>
            <VerifyPinModal
                isOpen={pinOpen}
                onClose={() => setPinOpen(false)}
                onVerified={() => {
                    setPinOpen(false);
                    setIsModalOpen(true);
                }}
                actionLabel="update payment type"
            />
            <Modal open={isModalOpen} setOpen={setIsModalOpen} width="w-1/4">
                <h2 className="text-xl font-semibold mb-4">
                    Edit Payment Type
                </h2>
                <form onSubmit={submit}>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700">
                            Payment Type
                        </label>
                        <select
                            value={paymentType}
                            onChange={(e) => setPaymentType(e.target.value)}
                            className="block w-full rounded-md bg-white px-3 py-2.5 text-base text-gray-900 focus:ring-pink-300 focus:border-pink-300 sm:text-sm/6"
                        >
                            <option value="" disabled>
                                Select Payment Type
                            </option>
                            {PAYMENT_TYPES.map((type) => (
                                <option key={type.value} value={type.value}>
                                    {type.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <button
                        type="submit"
                        disabled={loading || !paymentType}
                        className="bg-pink-400 p-2 w-full rounded-md text-white hover:bg-pink-300"
                    >
                        {loading ? "Saving..." : "Save"}
                    </button>
                </form>
            </Modal>
        </>
    );
}
