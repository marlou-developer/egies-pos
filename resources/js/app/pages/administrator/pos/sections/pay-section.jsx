import Button from "@/app/_components/button";
import Input from "@/app/_components/input";
import Modal from "@/app/_components/modal";
import {
    create_cart_thunk,
    update_cart_created_at_thunk,
    update_cart_items_created_at_thunk,
} from "@/app/redux/cart-thunk";
import { get_category_thunk } from "@/app/redux/category-thunk";
import { search_customer_thunk } from "@/app/redux/customer-thunk";
import { setCarts } from "@/app/redux/product-slice";
import store from "@/app/store/store";
import {
    BanknotesIcon,
    CheckIcon,
    CreditCardIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";
import { FaCartShopping } from "react-icons/fa6";
import { useDispatch } from "react-redux";
import {
    render,
    Printer,
    Text,
    Row,
    Line,
    Br,
    Cut,
} from "react-thermal-printer";
import Swal from "sweetalert2";
import PrintReceiptSection from "./print-receipt-section";
import Select from "@/app/_components/select";

export default function PaySection({
    total_price,
    totalItemDiscount,
    subtotal,
    totalDiscount,
    discount_per_order,
    data,
    shop,
}) {
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [customer, setCustomer] = useState(null);
    const [isSearchLoading, setIsSearchLoading] = useState(false);
    const [shouldPrint, setShouldPrint] = useState(false);
    const [form, setForm] = useState({
        customer_amount: null,
        change: 0,
        payment_type: null,
        datetime: new Date(
            new Date().getTime() - new Date().getTimezoneOffset() * 60000,
        )
            .toISOString()
            .slice(0, 16), // Current local datetime
    });
    const [productId, setProductId] = useState(null);
    const dispatch = useDispatch();
    const [id, setId] = useState(0);
    const [isDatetimeEditing, setIsDatetimeEditing] = useState(false); // Track if user is editing datetime
    const [blurTimeout, setBlurTimeout] = useState(null); // Track timeout ID
    const customerDropdownRef = useRef(null);

    // Close customer dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(e) {
            if (
                customerDropdownRef.current &&
                !customerDropdownRef.current.contains(e.target)
            ) {
                setCustomer(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Real-time clock update
    useEffect(() => {
        const interval = setInterval(() => {
            // Only update datetime if user is not currently editing it
            if (!isDatetimeEditing) {
                setForm((prevForm) => ({
                    ...prevForm,
                    datetime: new Date(
                        new Date().getTime() -
                            new Date().getTimezoneOffset() * 60000,
                    )
                        .toISOString()
                        .slice(0, 16),
                }));
            }
        }, 1000); // Update every second

        return () => clearInterval(interval); // Cleanup on unmount
    }, [isDatetimeEditing]);

    const discounts = form?.customer?.discounts ?? [];

    const discountMap = discounts.reduce((acc, curr) => {
        acc[curr.product_id] = curr;
        return acc;
    }, {});

    const filtered = data.map((item) => {
        const customer_discount = discountMap[item.id];
        return customer_discount ? { ...item, ...customer_discount } : item;
    });

    const list_of_available_discount = filtered
        .map((res) => (res.customer_discount ? res : null)) // return null instead of undefined
        .filter((item) => item !== null); // remove nulls

    const customer_total_discount = list_of_available_discount.reduce(
        (sum, item) => sum + Number(item.customer_discount) * Number(item.pcs),
        0,
    );
    const shipping_fee =
        form.is_credit && form.shipping_fee
            ? Number(form.shipping_fee) || 0
            : 0;
    const overall_total = total_price - customer_total_discount + shipping_fee;

    useEffect(() => {
        if (form.is_credit) {
            setForm({
                ...form,
                customer_amount: overall_total,
                change: 0,
            });
        }
    }, [form.is_credit, overall_total]);

    function reset_data(params) {
        setLoading(false);
        setIsOpen(false);
        setForm({
            customer_amount: null,
            change: 0,
            payment_type: null,
            datetime: new Date(
                new Date().getTime() - new Date().getTimezoneOffset() * 60000,
            )
                .toISOString()
                .slice(0, 16), // Reset to current local datetime
        });
        setCustomer(null);
        // Clear any existing timeout when resetting
        if (blurTimeout) {
            clearTimeout(blurTimeout);
            setBlurTimeout(null);
        }
        setIsDatetimeEditing(false);
    }
    useEffect(() => {
        if (!isOpen) {
            reset_data();
        }
    }, [isOpen]);

    const form_data = {
        customer_amount: form.customer_amount,
        change: form.change,
        payment_type: !form.is_credit ? form.payment_type : null,
        cart_items: filtered,
        total_price: overall_total,
        customer_total_discount: customer_total_discount ?? 0,
        discount_per_order: discount_per_order,
        shipping_fee: shipping_fee,
        total_item_discount: totalItemDiscount,
        sub_total: subtotal,
        total_discount: totalDiscount + (customer_total_discount ?? 0),
        is_credit: `${form?.is_credit}` ?? null,
        due_date: form?.due_date ?? null,
        customer_id: form?.customer?.id ?? null,
        shop: shop,
        order_id: form.order_id ?? null,
        customer_name: form.customer_name ?? null,
        shopee_store: form.shopee_store ?? null,
        datetime: form.datetime, // Include the datetime for created_at
    };
    async function submit_payment(params) {
        try {
            setLoading(true);
            const results = await store.dispatch(create_cart_thunk(form_data));
            setProductId(results?.data?.cart_id ?? "");
            await store.dispatch(get_category_thunk());
            setId(results?.data?.id);

            // Update the cart's created_at with the custom datetime
            if (results?.data?.id && form.datetime) {
                const datetimeFormatted =
                    form.datetime.replace("T", " ") + ":00"; // Convert to Y-m-d H:i:s format
                await store.dispatch(
                    update_cart_created_at_thunk({
                        id: results.data.id,
                        created_at: datetimeFormatted,
                    }),
                );

                // Also update cart items' created_at with the same datetime
                if (results?.data?.cart_id) {
                    await store.dispatch(
                        update_cart_items_created_at_thunk({
                            cart_id: results.data.cart_id,
                            created_at: datetimeFormatted,
                        }),
                    );
                }
            }

            if (shop == "Store") {
                Swal.fire({
                    title: "Print Receipt?",
                    text: "",
                    icon: "success",
                    showCancelButton: true,
                    confirmButtonColor: "#3085d6",
                    cancelButtonColor: "#d33",
                    confirmButtonText: "Print",
                }).then((result) => {
                    if (result.isConfirmed) {
                        if (result.isConfirmed) {
                            setShouldPrint(true);
                            setLoading(false);
                        }
                        Swal.fire({
                            icon: "success",
                            title: "Your cart has been saved",
                            showConfirmButton: false,
                            timer: 1500,
                        });
                    } else {
                        dispatch(setCarts([]));
                        reset_data();
                        setLoading(false);
                    }
                });
            } else {
                await Swal.fire({
                    icon: "success",
                    title: "Your cart has been saved",
                    showConfirmButton: false,
                    timer: 1500,
                });
                dispatch(setCarts([]));
                reset_data();
                setLoading(false);
            }
        } catch (error) {
            await Swal.fire({
                icon: "error",
                title: "Payment Unsuccessful",
                showConfirmButton: false,
                timer: 1500,
            });
            setLoading(false);
        }
    }
    async function search_customer(e) {
        setIsSearchLoading(true);
        const search = await store.dispatch(
            search_customer_thunk(e.target.value),
        );
        setCustomer(search.data);
        setIsSearchLoading(false);
    }
    function isFunctionDisable() {
        if (shop == "Store") {
            if (form.is_customer && form.change >= 0 && form.payment_type) {
                if (form.customer && form.is_credit && form.change >= 0) {
                    if (form.due_date) {
                        return false;
                    } else {
                        return true;
                    }
                } else {
                    if (form.customer && form.change >= 0) {
                        return false;
                    } else {
                        return true;
                    }
                }
            } else {
                if (form.change >= 0 && form.payment_type) {
                    return false;
                } else {
                    if (form.is_credit && form.due_date) {
                        return false;
                    } else {
                        return true;
                    }
                }
            }
        } else {
            // For Shopee, check if shopee_store is selected
            if (form.shopee_store) {
                return false;
            } else {
                return true;
            }
        }
    }

    const disabled = subtotal < discount_per_order;
    console.log("overall_total", disabled);
    return (
        <>
            <Button
                disabled={data.length == 0 || disabled}
                onClick={() => setIsOpen(true)}
                className="w-full bg-pink-500 hover:bg-pink-600"
            >
                PAY
            </Button>
            {shouldPrint && (
                <PrintReceiptSection
                    id={id}
                    productId={productId}
                    reset1={() => dispatch(setCarts([]))}
                    reset2={() => reset_data()}
                    data={form_data}
                    onPrinted={() => setShouldPrint(false)}
                />
            )}

            <Modal
                onClose={() => setIsOpen(false)}
                isOpen={isOpen}
                title={
                    <h2 className="text-xl font-semibold">
                        <u>PAYMENT METHOD</u>
                    </h2>
                }
            >
                <div className="flex flex-col gap-3">
                    {/* Cart Products Display */}
                    <div>
                        <Input
                            onChange={(e) => {
                                // Immediately set editing mode when user types
                                setIsDatetimeEditing(true);
                                // Clear any existing timeout
                                if (blurTimeout) {
                                    clearTimeout(blurTimeout);
                                    setBlurTimeout(null);
                                }
                                setForm({
                                    ...form,
                                    datetime: e.target.value,
                                });
                            }}
                            onFocus={() => {
                                // Clear any existing timeout when user focuses
                                if (blurTimeout) {
                                    clearTimeout(blurTimeout);
                                    setBlurTimeout(null);
                                }
                                setIsDatetimeEditing(true);
                            }}
                            onBlur={() => {
                                // Set a timeout to resume live clock after user stops editing
                                const timeoutId = setTimeout(() => {
                                    setIsDatetimeEditing(false);
                                }, 5000); // 5 seconds delay
                                setBlurTimeout(timeoutId);
                            }}
                            onClick={() => {
                                // Also pause on click (for better UX)
                                if (blurTimeout) {
                                    clearTimeout(blurTimeout);
                                    setBlurTimeout(null);
                                }
                                setIsDatetimeEditing(true);
                            }}
                            onKeyDown={() => {
                                // Pause on any key press
                                setIsDatetimeEditing(true);
                                if (blurTimeout) {
                                    clearTimeout(blurTimeout);
                                    setBlurTimeout(null);
                                }
                            }}
                            value={form?.datetime}
                            name="datetime"
                            label="Date & Time"
                            type="datetime-local"
                        />
                    </div>
                    {data && data.length > 0 && (
                        <div className="p-4 bg-gray-50 border border-gray-300 rounded-md">
                            <div className="font-black text-gray-800 mb-3">
                                Cart Products ({data.length}{" "}
                                {data.length === 1 ? "Product" : "Products"})
                            </div>
                            <div className="max-h-40 overflow-y-auto">
                                <div className="flex flex-col gap-2">
                                    {data.map((item, i) => {
                                        const price =
                                            Number(item.sub_price) || 0;
                                        const quantity = Number(item.pcs) || 0;
                                        const discount =
                                            Number(item.discount) || 0;
                                        const totalPrice = quantity * price;
                                        const totalDiscount = discount;

                                        return (
                                            <div
                                                className="flex items-center justify-between bg-white p-2 rounded border"
                                                key={i}
                                            >
                                                <div className="flex-1">
                                                    <div className="font-medium text-sm">
                                                        {item.name ||
                                                            "Unknown Product"}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        Qty: {quantity} × ₱
                                                        {price.toFixed(2)}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-bold text-sm">
                                                        ₱{totalPrice.toFixed(2)}
                                                    </div>
                                                    {discount > 0 && (
                                                        <div className="text-xs text-red-500">
                                                            ₱
                                                            {totalDiscount.toFixed(
                                                                2,
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {list_of_available_discount &&
                        list_of_available_discount?.length != 0 && (
                            <div className="p-4 bg-white border border-pink-500 rounded-md">
                                <div className="font-black">
                                    List of Item Discount
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    {list_of_available_discount?.map(
                                        (res, i) => {
                                            return (
                                                <div
                                                    className="flex items-center w-full justify-between"
                                                    key={i}
                                                >
                                                    <div className="flex-1">
                                                        {res.name}
                                                    </div>
                                                    <div className="flex-1">
                                                        Product Quantity:{" "}
                                                        {res.pcs}
                                                    </div>
                                                    <div className="flex-1">
                                                        Discounted Price:₱{" "}
                                                        {Number(res.pcs) *
                                                            Number(
                                                                res.customer_discount,
                                                            ).toFixed(2)}
                                                    </div>
                                                </div>
                                            );
                                        },
                                    )}
                                </div>
                            </div>
                        )}

                    <div className="flex flex-row gap-10 ">
                        <div class="flex-1 ">
                            <div class=" px-4 flex justify-between ">
                                <span class="font-semibold text-sm">
                                    Subtotal
                                </span>
                                <span class="font-bold">
                                    ₱{subtotal.toFixed(2)}
                                </span>
                            </div>

                            <div class=" px-4 flex justify-between ">
                                <span class="font-semibold text-sm">
                                    Customer Total Discount
                                </span>
                                <span class="font-bold">
                                    ₱{customer_total_discount?.toFixed(2)}
                                </span>
                            </div>
                            <div class=" px-4 flex justify-between ">
                                <span class="font-semibold text-sm">
                                    Discount Per Item
                                </span>
                                <span class="font-bold">
                                    ₱{totalItemDiscount?.toFixed(2)}
                                </span>
                            </div>

                            <div class=" px-4 flex justify-between ">
                                <span class="font-semibold text-sm">
                                    Discount Per Order
                                </span>
                                <span class="font-bold">
                                    ₱
                                    {isNaN(parseFloat(discount_per_order))
                                        ? "0.00"
                                        : parseFloat(
                                              discount_per_order,
                                          ).toFixed(2)}
                                </span>
                            </div>

                            <div class=" px-4 flex justify-between ">
                                <span class="font-semibold text-sm">
                                    Total Discount
                                </span>
                                <span class="font-bold">
                                    ₱
                                    {(
                                        totalDiscount +
                                        (customer_total_discount ?? 0)
                                    )?.toFixed(2)}
                                </span>
                            </div>

                            {shipping_fee > 0 && (
                                <div class=" px-4 flex justify-between ">
                                    <span class="font-semibold text-sm">
                                        Shipping Fee
                                    </span>
                                    <span class="font-bold">
                                        ₱{shipping_fee.toFixed(2)}
                                    </span>
                                </div>
                            )}

                            <div class="border-t-2 py-2 px-4 flex items-center justify-between">
                                <span class="font-semibold text-2xl">
                                    Total
                                </span>
                                <span class="font-bold text-2xl">
                                    ₱{overall_total.toFixed(2)}
                                </span>
                            </div>
                            <div class="border-t-2 py-2 px-4 flex items-center justify-between">
                                <span class="font-semibold text-2xl">
                                    Change
                                </span>
                                <span class="font-bold text-2xl">
                                    ₱{form.change.toFixed(2)}
                                </span>
                            </div>
                        </div>
                        <div className="border-pink-600 border-r border-2"></div>
                        {shop == "Shopee" && (
                            <div className="flex-1 flex flex-col gap-3">
                                <Select
                                    label="Shopee Store"
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            shopee_store: e.target.value,
                                        })
                                    }
                                    options={[
                                        {
                                            label: "",
                                            value: "",
                                        },
                                        {
                                            label: "You Glow Darling PH",
                                            value: "You Glow Darling PH",
                                        },
                                        {
                                            label: "Beauty In Pink",
                                            value: "Beauty In Pink",
                                        },
                                    ]}
                                />
                            </div>
                        )}
                        {shop == "Store" && (
                            <div className="flex-1 flex flex-col gap-3">
                                <div className="flex gap-3">
                                    <input
                                        id="is_customer"
                                        name="is_customer"
                                        type="checkbox"
                                        checked={form.is_customer}
                                        onChange={(e) => {
                                            setForm({
                                                ...form,
                                                customer: null,
                                                [e.target.name]:
                                                    e.target.checked,
                                            });
                                            // Reset customer search results when unchecking
                                            if (!e.target.checked) {
                                                setCustomer(null);
                                            }
                                        }}
                                        className="h-5 w-5 rounded border-pink-500 text-pink-600 focus:ring-pink-500 checked:bg-pink-600 checked:hover:bg-pink-600"
                                    />
                                    <span>Is Regular Customer?</span>
                                </div>

                                {form.is_customer && (
                                    <div className="flex gap-3">
                                        <input
                                            id="is_credit"
                                            name="is_credit"
                                            type="checkbox"
                                            checked={form.is_credit}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    due_date: null,
                                                    shipping_fee: null,
                                                    [e.target.name]:
                                                        e.target.checked,
                                                })
                                            }
                                            className="h-5 w-5 rounded border-pink-500 text-pink-600 focus:ring-pink-500 checked:bg-pink-600 checked:hover:bg-pink-600"
                                        />
                                        <span>Is Credit?</span>
                                    </div>
                                )}

                                {form.is_customer && (
                                    <div
                                        className="relative"
                                        ref={customerDropdownRef}
                                    >
                                        {form?.customer ? (
                                            <div className="mb-1.5">
                                                <label className="block text-sm font-medium text-gray-700">
                                                    Customer
                                                </label>
                                                <div className="flex items-center gap-2 px-3 py-2 border border-pink-400 rounded-md bg-pink-50">
                                                    <CheckIcon className="h-4 w-4 text-pink-500 shrink-0" />
                                                    <span className="flex-1 capitalize text-sm font-medium text-gray-900 truncate">
                                                        {form.customer.name}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setForm({
                                                                ...form,
                                                                customer: null,
                                                            });
                                                            setCustomer(null);
                                                        }}
                                                        className="shrink-0 text-pink-500 hover:text-pink-700 text-lg leading-none font-bold"
                                                        title="Remove customer"
                                                    >
                                                        &times;
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <Input
                                                    onChange={(e) =>
                                                        search_customer(e)
                                                    }
                                                    name="customer"
                                                    label="Search Customer"
                                                />
                                                {!isSearchLoading &&
                                                    customer?.length == 0 &&
                                                    customer !== null && (
                                                        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg px-3 py-2 text-red-600 text-sm">
                                                            Customer not found!
                                                        </div>
                                                    )}
                                                {customer?.length > 0 && (
                                                    <div className="absolute z-50 left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white border border-gray-200 rounded-md shadow-lg">
                                                        {customer.map(
                                                            (c, i) => (
                                                                <button
                                                                    key={i}
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setForm(
                                                                            {
                                                                                ...form,
                                                                                customer:
                                                                                    c,
                                                                            },
                                                                        )
                                                                    }
                                                                    className="w-full text-left capitalize px-4 py-2 text-sm text-gray-900 hover:bg-pink-50 hover:text-pink-700 border-b border-gray-100 last:border-b-0"
                                                                >
                                                                    {c.name}
                                                                </button>
                                                            ),
                                                        )}
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                )}
                                {form?.is_credit &&
                                    form?.is_customer &&
                                    form?.customer && (
                                        <Input
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    due_date: e.target.value,
                                                })
                                            }
                                            value={form.due_date}
                                            type="date"
                                            label="Due Date"
                                        />
                                    )}
                                <div className="mt-1">
                                    <Input
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                customer_amount: e.target.value,
                                                change:
                                                    parseFloat(
                                                        e.target.value == ""
                                                            ? 0
                                                            : e.target.value,
                                                    ) - overall_total,
                                            })
                                        }
                                        disabled={form.is_credit}
                                        value={form?.customer_amount}
                                        name="amount"
                                        label="Cash/Amount"
                                    />
                                </div>
                                {/* <Input
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            customer_amount: e.target.value,
                                            change:
                                                parseFloat(
                                                    e.target.value == ""
                                                        ? 0
                                                        : e.target.value,
                                                ) - overall_total,
                                        })
                                    }
                                    disabled={form.is_credit}
                                    value={form?.customer_amount}
                                    name="amount"
                                    label="Cash/Amount"
                                /> */}
                                {form.is_credit && (
                                    <Input
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                shipping_fee: e.target.value,
                                            })
                                        }
                                        value={form?.shipping_fee}
                                        name="shipping_fee"
                                        label="Shipping Fee (optional)"
                                    />
                                )}
                                {!form.is_credit && (
                                    <select
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                payment_type: e.target.value,
                                            })
                                        }
                                        className="rounded-md"
                                        label="Mode of Payment"
                                    >
                                        <option disabled selected>
                                            Mode of Payment:
                                        </option>
                                        <option value="Cash">Cash</option>
                                        <option value="E-Wallet">
                                            E-Wallet (Gcash, PayMaya, etc)
                                        </option>
                                        <option value="Bank Transfer">
                                            Bank Transfer
                                        </option>
                                        <option value="Credit/Debit Card">
                                            Credit/Debit Card
                                        </option>
                                    </select>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="mt-12">
                        {shop == "Store" && !form?.is_credit && (
                            <Button
                                disabled={isFunctionDisable()}
                                loading={loading}
                                onClick={submit_payment}
                                className="w-full bg-pink-500 hover:bg-pink-600"
                            >
                                <div className="flex gap-3">
                                    <BanknotesIcon className="h-6 w-6 text-white" />{" "}
                                    <div>PAY CASH</div>
                                </div>
                            </Button>
                        )}

                        {shop == "Store" && form?.is_credit && (
                            <Button
                                disabled={isFunctionDisable()}
                                loading={loading}
                                onClick={submit_payment}
                                className="w-full bg-blue-500 hover:bg-blue-600"
                            >
                                <div className="flex gap-3">
                                    <CreditCardIcon className="h-5 w-5" />
                                    <div>CREDIT</div>
                                </div>
                            </Button>
                        )}

                        {shop == "Shopee" && (
                            <Button
                                disabled={isFunctionDisable()}
                                loading={loading}
                                onClick={submit_payment}
                                className="w-full bg-orange-700 hover:bg-orange-800"
                            >
                                <div className="flex gap-3">
                                    <FaCartShopping className="h-5 w-5" />
                                    <div>PROCEED SHOPEE</div>
                                </div>
                            </Button>
                        )}
                    </div>
                </div>
            </Modal>
        </>
    );
}
