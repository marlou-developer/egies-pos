
import { delete_cart_item_thunk, delete_cart_thunk, get_cart_by_id_thunk } from "@/app/redux/cart-thunk";
import { delete_product_thunk, get_product_thunk } from "@/app/redux/product-thunk";
import { delete_supplier_thunk, get_supplier_thunk } from "@/app/redux/supplier-thunk";
import { delete_user_thunk, get_users_thunk } from "@/app/redux/user-thunk";
import store from "@/app/store/store";
import Modal from "@/Components/Modal";
import VerifyPinModal from "@/app/_components/verify-pin-modal";
import { PencilSquareIcon, TrashIcon } from "@heroicons/react/20/solid";
import { message, Tooltip } from "antd";
import React, { useState } from "react";
import { FaTrashCan } from "react-icons/fa6";

export default function RemoveProductSection({ data }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [pinOpen, setPinOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const cart_id = window.location.pathname.split("/")[3];


    const deleteUser = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await store.dispatch(
                delete_cart_item_thunk(data.id)
            );
            await store.dispatch(get_cart_by_id_thunk(cart_id));
            message.success("Removed Successfully!");
            setIsModalOpen(false);
        } catch (error) {
            message.error("Failed to Removed Item. Please try again."); // Show error message
        } finally {
            setLoading(false); // Always reset loading state
        }
    };

    const handleClose = () => {
        setIsModalOpen(false);
    };

    return (
        <>
            <Tooltip title="Remove Product on Sales">
                <button
                    className="inline-flex items-center justify-center gap-x-1.5 rounded-md bg-red-400 hover:bg-red-500 p-3 text-sm font-semibold text-gray-900 shadow-xs ring-1 ring-gray-300 ring-inset"
                    onClick={() => setPinOpen(true)}
                >
                    <FaTrashCan className="size-3.5 text-white" />
                </button>
            </Tooltip>
            <VerifyPinModal
                isOpen={pinOpen}
                onClose={() => setPinOpen(false)}
                onVerified={() => {
                    setPinOpen(false);
                    setIsModalOpen(true);
                }}
                actionLabel="remove this product"
            />
            <Modal open={isModalOpen} setOpen={() => { setIsModalOpen(false); setPinOpen(false); }} onClose={() => { setIsModalOpen(false); setPinOpen(false); }} width="w-1/4">
                <h2 className="text-xl font-semibold mb-4">
                    Are you sure you want to remove {data?.product?.name}?
                </h2>
                <form action="" onSubmit={deleteUser}>
                    <div className="flex w-full gap-5">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="bg-blue-400 p-2 w-full rounded-md text-white hover:bg-blue-300"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={loading}
                            type="submit"
                            className="bg-green-400 p-2 w-full rounded-md text-white hover:bg-green-300"
                        >

                            {
                                loading ? 'Loading...' : 'Confirm'
                            }
                        </button>
                    </div>
                </form>
            </Modal>
        </>
    );
}
