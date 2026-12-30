import React, { useState } from "react";
import { useSelector } from "react-redux";
import {
    Page,
    Text,
    View,
    Document,
    StyleSheet,
    PDFViewer,
    Image,
} from "@react-pdf/renderer";
import Modal from "@/app/_components/modal";
import moment from "moment";
import { peso_value } from "@/app/lib/peso";
import { FaPrint, FaFileExcel } from "react-icons/fa6";

const styles = StyleSheet.create({
    page: {
        padding: 20,
        fontSize: 10,
        fontFamily: "Helvetica",
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 20,
    },
    logo: {
        width: "60%",
        height: "100px",
    },
    companyInfo: {
        textAlign: "right",
    },
    invoiceTitle: {
        fontSize: 20,
        fontWeight: "bold",
    },
    section: {
        marginBottom: 10,
    },
    tableHeader: {
        flexDirection: "row",
        borderBottomWidth: 1,
        backgroundColor: "#f0f0f0",
        padding: 5,
    },
    tableRow: {
        flexDirection: "row",
        borderBottomWidth: 1,
        padding: 5,
    },
    tableCol: {
        flex: 1,
        paddingHorizontal: 2,
    },
    notes: {
        marginTop: 20,
        fontStyle: "italic",
    },
    totalSection: {
        marginTop: 10,
        alignItems: "flex-end",
    },
    totalRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
    },
    bold: {
        fontWeight: "bold",
    },
});
const getStatus = (quantity) =>
    quantity == 0 ? "Out of Stock" : quantity <= 10 ? "Low Stock" : "In Stock";

const getLastStockDate = (stocks) =>
    stocks?.length > 0
        ? new Date(
              [...stocks].sort((a, b) => new Date(b.date) - new Date(a.date))[0]
                  .date,
          ).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
          })
        : "No Stocks Added";

export default function PrintSection() {
    const [isOpen, setIsOpen] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const { products, selectedStocks } = useSelector(
        (state) => state.products,
    ) || {
        products: { data: [], total: 0, last_page: 1 },
    };

    const openPreview = () => {
        setIsGenerating(true);
        setIsOpen(true);
    };

    const exportToExcel = async () => {
        setIsExporting(true);
        try {
            const ExcelJS = (await import("exceljs")).default;
            const workbook = new ExcelJS.Workbook();
            const sheet = workbook.addWorksheet("Stocks Report");

            sheet.columns = [
                { header: "Product", key: "name", width: 35 },
                { header: "Stocks", key: "quantity", width: 12 },
                { header: "Cost Price", key: "cost", width: 15 },
                { header: "Status", key: "status", width: 15 },
                {
                    header: "Date last stock(s) added",
                    key: "lastDate",
                    width: 25,
                },
                {
                    header: "Total Inventory Retail Price",
                    key: "retail",
                    width: 28,
                },
                {
                    header: "Total Inventory Capital",
                    key: "capital",
                    width: 25,
                },
            ];
            sheet.getRow(1).font = { bold: true };

            selectedStocks.forEach((item) => {
                sheet.addRow({
                    name: item.name,
                    quantity: Number(item.quantity),
                    cost: Number(item.cost),
                    status: getStatus(item.quantity),
                    lastDate: getLastStockDate(item.stocks),
                    retail: Number(item.quantity) * Number(item.srp),
                    capital: Number(item.quantity) * Number(item.cost),
                });
            });

            ["cost", "retail", "capital"].forEach((key) => {
                sheet.getColumn(key).numFmt = '"PHP" #,##0.00';
            });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `stocks-report-${moment().format("YYYY-MM-DD")}.xlsx`;
            link.click();
            URL.revokeObjectURL(url);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <>
            {selectedStocks.length != 0 && (
                <>
                    <button
                        onClick={openPreview}
                        disabled={isGenerating}
                        className="p-2 items-center bg-pink-700 rounded-lg flex hover:bg-pink-600 text-white disabled:opacity-60"
                    >
                        {selectedStocks.length} &nbsp;
                        <FaPrint className="mr-1" /> PRINT
                    </button>
                    <button
                        onClick={exportToExcel}
                        disabled={isExporting}
                        className="p-2 items-center bg-green-700 rounded-lg flex hover:bg-green-600 text-white disabled:opacity-60"
                    >
                        <FaFileExcel className="mr-1" />
                        {isExporting ? "EXPORTING..." : "EXCEL"}
                    </button>
                </>
            )}

            <Modal
                width="max-w-7xl"
                isOpen={isOpen}
                onClose={() => {
                    setIsOpen(false);
                    setIsGenerating(false);
                }}
            >
                <div className="p-3 relative">
                    {isGenerating && (
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/80">
                            <div className="h-10 w-10 animate-spin rounded-full border-4 border-pink-200 border-t-pink-700" />
                            <p className="mt-3 text-sm text-gray-600">
                                Generating document...
                            </p>
                        </div>
                    )}
                    <PDFViewer
                        style={{ width: "100%", height: "85vh" }}
                        onLoad={() => setIsGenerating(false)}
                    >
                        <Document>
                            <Page size="A4" style={styles.page}>
                                {/* Header */}
                                <View style={styles.header}>
                                    <Image
                                        src="/images/logo.png"
                                        style={styles.logo}
                                    />
                                    <View style={styles.companyInfo}>
                                        <Text style={styles.invoiceTitle}>
                                            STOCKS REPORT
                                        </Text>
                                        {/* <Text># INVOICE-{cart_id}</Text> */}
                                    </View>
                                </View>

                                {/* Company Info */}
                                <View style={styles.section}>
                                    <Text style={styles.bold}>
                                        Egie’s Beauty Boutique
                                    </Text>
                                    <Text>Rizal Street</Text>
                                    <Text>
                                        San Carlos City, Negros Occidental 6127
                                    </Text>
                                    <Text>Philippines</Text>
                                </View>

                                {/* Billing Info */}
                                <View style={styles.section}>
                                    {/* <Text>
                                            Bill To:{" "}
                                            <Text style={styles.bold}>
                                                {cart?.data?.customer?.name}
                                            </Text>
                                        </Text>
                                        <Text>Invoice Date: {moment().format("LLL")}</Text> */}
                                    {/* <Text>Terms: Net 15</Text> */}
                                    <Text>Date: {moment().format("LL")}</Text>
                                </View>

                                {/* Table Header */}
                                <View style={styles.tableHeader}>
                                    <Text
                                        style={[styles.tableCol, { flex: 1 }]}
                                    >
                                        Product
                                    </Text>
                                    <Text style={styles.tableCol}>Stocks</Text>
                                    <Text style={styles.tableCol}>
                                        Cost Price
                                    </Text>
                                    <Text
                                        style={[styles.tableCol, { flex: 1 }]}
                                    >
                                        Status
                                    </Text>
                                    <Text
                                        style={[styles.tableCol, { flex: 1 }]}
                                    >
                                        Date last stock(s) added
                                    </Text>
                                    <Text
                                        style={[styles.tableCol, { flex: 1 }]}
                                    >
                                        Total Inventory Retail Price
                                    </Text>
                                    <Text
                                        style={[styles.tableCol, { flex: 1 }]}
                                    >
                                        Total Inventory Capital
                                    </Text>
                                </View>

                                {/* Table Rows */}
                                {selectedStocks?.map((item, index) => {
                                    return (
                                        <View
                                            style={styles.tableRow}
                                            key={index}
                                        >
                                            <Text
                                                style={[
                                                    styles.tableCol,
                                                    { flex: 1 },
                                                ]}
                                            >
                                                {item.name}
                                            </Text>
                                            <Text style={styles.tableCol}>
                                                {item.quantity}
                                            </Text>
                                            <Text style={styles.tableCol}>
                                                PHP{" "}
                                                {Number(item.cost).toFixed(2)}
                                            </Text>
                                            <Text
                                                style={[
                                                    styles.tableCol,
                                                    { flex: 1 },
                                                ]}
                                            >
                                                {item.quantity == 0
                                                    ? "Out of Stock"
                                                    : item.quantity <= 10
                                                      ? "Low Stock"
                                                      : "In Stock"}
                                            </Text>
                                            <Text
                                                style={[
                                                    styles.tableCol,
                                                    { flex: 1 },
                                                ]}
                                            >
                                                {item.stocks?.length > 0
                                                    ? new Date(
                                                          [...item.stocks].sort(
                                                              (a, b) =>
                                                                  new Date(
                                                                      b.date,
                                                                  ) -
                                                                  new Date(
                                                                      a.date,
                                                                  ),
                                                          )[0].date,
                                                      ).toLocaleDateString(
                                                          "en-US",
                                                          {
                                                              year: "numeric",
                                                              month: "short",
                                                              day: "numeric",
                                                          },
                                                      )
                                                    : "No Stocks Added"}
                                            </Text>
                                            <Text
                                                style={[
                                                    styles.tableCol,
                                                    { flex: 1 },
                                                ]}
                                            >
                                                PHP{" "}{Number(item.quantity) *
                                                    Number(item.srp)}
                                            </Text>
                                            <Text
                                                style={[
                                                    styles.tableCol,
                                                    { flex: 1 },
                                                ]}
                                            >
                                                PHP{" "}
                                                {Number(item.quantity) *
                                                    Number(item.cost)}
                                            </Text>
                                        </View>
                                    );
                                })}

                                {/* Totals */}
                                <View style={styles.totalSection}>
                                    {/* <View style={styles.totalRow}>
                                            <Text>Payment Status: {cart.data?.status}</Text>
                                        </View>
                                        <View style={styles.totalRow}>
                                            <Text>
                                                Subtotal Price:{" "}
                                                {peso_value(Number(cart.data?.sub_total))}
                                            </Text>
                                        </View>
                                        <View style={styles.totalRow}>
                                            <Text>
                                                Discount Price:{" "}
                                                {peso_value(Number(
                                                    cart.data?.customer_total_discount
                                                ))}
                                            </Text>
                                        </View> */}
                                    {/* <View style={styles.totalRow}>
                                            <Text>Sf: PHP{shippingFee.toLocaleString()}</Text>
                                        </View> */}
                                    {/* <View style={styles.totalRow}>
                                            <Text style={styles.bold}>
                                                Total:{" "}
                                                {peso_value(Number(cart.data?.total_price))}
                                            </Text>
                                        </View> */}
                                    {/* <View style={styles.totalRow}>
                                            <Text style={styles.bold}>
                                                Balance Due: PHP{total.toLocaleString()}
                                            </Text>
                                        </View> */}
                                </View>

                                {/* Notes */}
                                <Text style={styles.notes}>
                                    Notes: Thanks for your business.
                                </Text>
                            </Page>
                        </Document>
                    </PDFViewer>
                </div>
            </Modal>
        </>
    );
}
