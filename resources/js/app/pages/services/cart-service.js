import axios from "axios";

export function update_cart_created_at_service(data) {
    try {
        const result = axios.post("/api/update_cart_created_at", data);

        return result;
    } catch (error) {}
}

export function update_cart_payment_type_service(data) {
    return axios.post("/api/update_cart_payment_type", data);
}

export function update_cart_items_created_at_service(data) {
    try {
        const result = axios.post("/api/update_cart_items_created_at", data);

        return result;
    } catch (error) {}
}

export function return_per_item_service(data) {
    try {
        const result = axios.post("/api/return_per_item", data);

        return result;
    } catch (error) {}
}

export function update_is_read_service(data) {
    try {
        const result = axios.post("/api/update_is_read", data);

        return result;
    } catch (error) {}
}

export function edit_payment_service(data) {
    try {
        const result = axios.post("/api/edit_payment", data);
        return result;
    } catch (error) {}
}

export function update_payment_service(data) {
    try {
        const result = axios.post("/api/update_payment", data);
        return result;
    } catch (error) {}
}

export function delete_credit_payment_service(id) {
    try {
        const result = axios.delete(`/api/credit_payment/${id}`);
        return result;
    } catch (error) {}
}

export function edit_discount_service(data) {
    try {
        const result = axios.post("/api/edit_discount", data);
        return result;
    } catch (error) {}
}

export function edit_quantity_service(data) {
    try {
        const result = axios.post("/api/edit_quantity", data);
        return result;
    } catch (error) {}
}

export function create_cart_service(data) {
    try {
        const result = axios.post("/api/cart", data);
        return result;
    } catch (error) {}
}

export function get_report_items_service() {
    try {
        const result = axios.get("/api/report_items");
        return result;
    } catch (error) {}
}

export function get_report_service() {
    try {
        const result = axios.get("/api/get_report" + window.location.search);
        return result;
    } catch (error) {}
}

export function get_over_due_service() {
    try {
        const result = axios.get("/api/get_over_due");
        return result;
    } catch (error) {}
}

export function update_all_status_service(data) {
    try {
        const result = axios.post("/api/update_all_status", data);

        return result;
    } catch (error) {}
}
export function update_status_service(data) {
    try {
        const result = axios.post("/api/update_status", data);

        return result;
    } catch (error) {}
}

export function add_payment_service(data) {
    try {
        const result = axios.post("/api/credit_payment", data);
        return result;
    } catch (error) {}
}

export function get_shopee_service() {
    try {
        const result = axios.get("/api/get_shopee" + window.location.search);
        return result;
    } catch (error) {}
}
export function get_sales_service() {
    try {
        const result = axios.get("/api/get_sales" + window.location.search);
        return result;
    } catch (error) {}
}
export function get_cart_credit_service() {
    try {
        const result = axios.get(
            "/api/get_cart_credit" + window.location.search
        );
        return result;
    } catch (error) {}
}

export function get_cart_service() {
    try {
        const result = axios.get("/api/cart" + window.location.search);
        return result;
    } catch (error) {}
}

export async function get_cart_by_id_service(id) {
    const res = await axios.get("/api/cart/" + id);
    return res;
}

export function delete_cart_service(id) {
    try {
        const result = axios.delete(`/api/cart/${id}`);
        return result;
    } catch (error) {}
}

export function delete_cart_item_service(id) {
    try {
        const result = axios.delete(`/api/cart_item/${id}`);
        return result;
    } catch (error) {}
}

export function update_cart_service(data) {
    try {
        const result = axios.put(`/api/cart/${data.id}`, data);
        return result;
    } catch (error) {}
}

export function update_customer_service(data) {
    try {
        const result = axios.put(`/api/update_customer/${data.id}`, data);
        return result;
    } catch (error) {}
}
