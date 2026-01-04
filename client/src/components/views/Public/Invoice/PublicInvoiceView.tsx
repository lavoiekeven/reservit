import React, { useEffect, useRef } from "react";
import {
    Box,
    Typography,
    Divider,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Stack
} from "@mui/material";

import request from '../../../../helpers/myAxios';
import { Link, useSearchParams } from 'react-router-dom';
import { Delete } from "@mui/icons-material";
import i18next, { t } from "i18next";
import { useTranslation } from "react-i18next";
import { PublicInvoice } from "../../../../types/PublicInvoice";
import moment from "moment";
import { numberToPriceString, paymentSourceToString } from "../../../../helpers/Tools";
import useAppSettings from '../../../hooks/AppSettingsProvider';


export const InvoicePrintable: React.FC = () => {
    const { appSettings } = useAppSettings();
    const printRef = useRef<HTMLDivElement>(null);

    const [state, setState] = React.useState<{ invoice: PublicInvoice | null }>({ invoice: null });

    const [searchParams] = useSearchParams();
    const invoiceId = searchParams.get("invoiceId");

    useEffect(() => {
        request().get('/api/public/invoice', { params: { invoiceId } }).then((res) => {
            setState({ invoice: res.data.invoice });


        }).catch((err) => {
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [invoiceId])

    const handlePrint = () => {
        if (printRef.current) {
            const printContent = printRef.current.innerHTML;
            const WinPrint = window.open("", "", "width=900,height=650");
            WinPrint?.document.write(`
        <html>
          <head>
            <title>Invoice</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
              th { background-color: #f5f5f5; }
              h4, h6 { margin: 0; }
              .chip { display: inline-block; padding: 4px 8px; border-radius: 12px; color: white; }
              .paid { background-color: #4caf50; }
              .pending { background-color: #ff9800; }
              .cancelled { background-color: #f44336; }
            </style>
          </head>
          <body>
            ${printContent}
          </body>
        </html>
      `);
            WinPrint?.document.close();
            WinPrint?.focus();
            WinPrint?.print();
            WinPrint?.close();
        }
    };

    if (!state.invoice?.invoiceNumber)
        return <Box sx={{ p: 2 }}>{t("Invoice.loading")}</Box>;

    const styles = {
        page: {
            padding: 4,
            maxWidth: 800,
            margin: "auto",
            backgroundColor: "#fff",
            color: "#000",
            "@media print": {
                boxShadow: "none",
                margin: 0,
                padding: 2
            }
        }
    };

    const {
        invoiceNumber,
        creationDate,
        amount_paid,
        company,
        customer,
        lineItems,
        taxes,
        payments,
        total_excluding_tax,
        tax,
        total
    } = state.invoice;

    let taxesLabel = "";
    for (const t of appSettings.taxes) {
        if (taxesLabel !== "")
            taxesLabel += ", ";
        taxesLabel += t.name;
        if (t.licenceNumber && t.licenceNumber !== "") {
            taxesLabel += `: ${t.licenceNumber}`;
        }
    }

    return (
        <Box sx={styles.page}>
            {/* HEADER */}
            <Stack direction="row" justifyContent="space-between" mb={4}>
                <img style={{ height: '100px' }} src={'/api/images/' + appSettings.companyLogoImageUid} alt="CampingDomaineLavoie" />
                <Box textAlign="right" sx={{ mt: 1 }}>
                    <Typography variant="h5">{t("Invoice.invoice")}</Typography>
                    <Typography># {invoiceNumber}</Typography>
                    <Typography variant="body2">
                        {moment(creationDate).format("YYYY-MM-DD")}
                    </Typography>
                </Box>
            </Stack>

            <Divider />
            <Stack direction="row" justifyContent="space-between" mb={4} sx={{ mt: 2 }}>
                <Box>
                    <Typography variant="h5" fontWeight={700}>
                        {company.name}
                    </Typography>
                    <Typography variant="body2">
                        {[company.address1, company.address2].filter(Boolean).join(", ")}
                    </Typography>
                    <Typography variant="body2">
                        {[company.city, company.state, company.zipcode].filter(Boolean).join(", ")}
                    </Typography>
                    <Typography variant="body2">{company.country}</Typography>
                    <Typography variant="body2">{company.email}</Typography>
                    <Typography variant="body2">{company.phone}</Typography>
                </Box>
                {/* CUSTOMER */}
                <Box>
                    <Typography fontWeight={600}>{t("Invoice.billTo")}</Typography>
                    <Typography>
                        {customer.first_name} {customer.last_name}
                    </Typography>
                    <Typography variant="body2">{customer.address1}</Typography>
                    <Typography variant="body2">
                        {[customer.city, customer.state, customer.zipcode].filter(Boolean).join(", ")}
                    </Typography>
                    <Typography variant="body2">{customer.country}</Typography>
                    <Typography variant="body2">{customer.email}</Typography>
                    <Typography variant="body2">{customer.phone}</Typography>
                </Box>
            </Stack>

            {/* LINE ITEMS */}
            <Table size="small">
                <TableHead>
                    <TableRow>
                        <TableCell>{t("Invoice.description")}</TableCell>
                        <TableCell align="right">{t("Invoice.qty")}</TableCell>
                        <TableCell align="right">{t("Invoice.unit")}</TableCell>
                        <TableCell align="right">{t("Invoice.total")}</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {lineItems.map((item, i) => (
                        <TableRow key={i}>
                            <TableCell>{item.description}</TableCell>
                            <TableCell align="right">{item.quantity}</TableCell>
                            <TableCell align="right">
                                {numberToPriceString(item.unit_amount_excluding_tax)}
                            </TableCell>
                            <TableCell align="right">
                                {numberToPriceString(item.amount_excluding_tax)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>

            {/* TOTALS */}
            <Box mt={3} maxWidth={300} ml="auto">
                <Row label={t("Invoice.subtotal")} value={numberToPriceString(total_excluding_tax)} />
                <Divider sx={{ my: 1 }} />
                {taxes.map((t, i) => (
                    <Row key={i} label={t.taxe.name} value={numberToPriceString(t.amount)} />
                ))}
                <Divider sx={{ my: 1 }} />
                <Row label={t("Invoice.tax")} value={numberToPriceString(tax)} />
                <Divider sx={{ my: 1 }} />
                <Row label={t("Invoice.total")} value={numberToPriceString(total)} bold />
            </Box>
            <Box>
                {taxesLabel && <Typography variant="caption" mt={2}>
                    ( {taxesLabel} )
                </Typography>
                }
            </Box>

            {/* PAYMENTS */}
            {payments.length > 0 && (
                <Box mt={2}>
                    <Typography fontWeight={600} mb={1}>
                        {t("Invoice.payments")}
                    </Typography>
                    {payments.map((p, i) => (
                        <>
                            <Typography key={i} variant="body2">
                                {moment(p.paymentDate).format("YYYY-MM-DD")} — {paymentSourceToString(p.paymentSource)} —{" "}
                                {numberToPriceString(p.paymentAmount)}
                            </Typography>
                            {(p.refundAmount ?? 0) > 0 && (
                                <Typography key={i + "-refund"} variant="body2" color="error">
                                    {moment(p.paymentDate).format("YYYY-MM-DD")} — {t("Invoice.refund")} — (
                                    {numberToPriceString(p.refundAmount)})
                                </Typography>
                            )

                            }
                        </>
                    ))}
                    <Typography key={"total"} variant="body2" fontWeight={700} mt={2}>
                        {t("Invoice.total")} : {numberToPriceString(amount_paid)}
                    </Typography>
                </Box>
            )}
        </Box>
    );

    function Row({
        label,
        value,
        bold
    }: {
        label: string;
        value: string;
        bold?: boolean;
    }) {
        return (
            <Stack direction="row" justifyContent="space-between">
                <Typography fontWeight={bold ? 700 : 400}>{label}</Typography>
                <Typography fontWeight={bold ? 700 : 400}>
                    {value}
                </Typography>
            </Stack>
        );
    }
}




