import RefreshIcon from '@mui/icons-material/Refresh';
import { Box, Button, Card, Dialog, DialogContent, Grid2 as Grid, Typography, useTheme } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { ColDef, RowDoubleClickedEvent } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import i18next from 'i18next';
import moment from 'moment';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import request from '../../../../helpers/myAxios';
import { Invoice, Reservation } from '../../../../types/Reservation';
import { useNotify } from '../../../hooks/NotifyProvider';
import Header from '../../../Header';
import { numberToPriceString } from '../../../../helpers/Tools';
import InvoiceDetails from '../../../InvoiceDetails';
import PaymentDetails from '../../../PaymentDetails';
import useAppSettings from '../../../hooks/AppSettingsProvider';


const InvoiceView = (/*props: InvoiceViewProps*/) => {
    const [fromDate, setFromDate] = React.useState<Date>(moment().subtract(1, 'months').startOf('d').toDate());
    const [toDate, setToDate] = React.useState<Date>(moment().endOf('d').toDate());
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

    const [colDefs, setColDefs] = useState<ColDef<Invoice, any>[]>([]);

    const gridRef = useRef<AgGridReact>(null);
    const contentRef = useRef<any>(null);

    const { appSettings } = useAppSettings();

    const handleSearch = () => {
        const params: any = { fromDate: moment(fromDate).format('YYYY-MM-DD'), toDate: moment(toDate).format('YYYY-MM-DD') };

        request().get('/api/invoice', { params }).then((res) => {
            setInvoices(res.data);
        }).catch((_err) => {
            setInvoices([]);
        });
    }

    useEffect(() => {
        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fromDate, toDate]);

    useEffect(() => {
        const defs: ColDef<Invoice, any>[] = [];

        defs.push({ headerName: i18next.t('InvoiceView.creationDate'), valueGetter: p => moment(p.data?.creation_date).format('YYYY-MM-DD HH:mm:ss'), width: 210 });
        defs.push({ headerName: i18next.t('InvoiceView.shortId'), valueGetter: p => p.data?.short_id, width: 50 });
        defs.push({ headerName: i18next.t('InvoiceView.totalExcludingTax'), valueGetter: p => numberToPriceString(p.data?.total_excluding_tax), width: 100 });
        for (const tax of appSettings?.taxes ?? []) {
            defs.push({
                headerName: tax.name, valueGetter: p => {
                    return numberToPriceString(p.data?.taxes?.find(t => t.taxe.name === tax.name)?.amount ?? 0);
                }
                , width: 100
            }
            );
        }
        defs.push({ headerName: i18next.t('InvoiceView.total'), valueGetter: p => numberToPriceString(p.data?.total), width: 100 });
        defs.push({ headerName: i18next.t('InvoiceView.amountPaid'), valueGetter: p => numberToPriceString(p.data?.amount_paid), width: 125 });
        defs.push({ headerName: i18next.t('InvoiceView.Customer'), valueGetter: p => p.data?.customer?.first_name + ' ' + p.data?.customer?.last_name, width: 210 });
        defs.push({ headerName: i18next.t('InvoiceView.status'), valueGetter: p => p.data?.status, width: 210 });
        defs.push({ headerName: i18next.t('InvoiceView.email'), valueGetter: p => p.data?.customer?.email, width: 210 });
        defs.push({ headerName: i18next.t('InvoiceView.phone'), valueGetter: p => p.data?.customer?.phone, width: 210 });

        setColDefs(defs);

        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appSettings]);

    const handleDoubleClicked = useCallback((event: RowDoubleClickedEvent<Invoice>) => {
        if (event.data)
            setSelectedInvoice(event.data);
    }, [])

    const fields = [
        { label: i18next.t('InvoiceView.creationDate'), value: moment(selectedInvoice?.creation_date).format('YYYY-MM-DD HH:mm:ss') },
        { label: i18next.t('InvoiceView.shortId'), value: selectedInvoice?.short_id },
        { label: i18next.t('InvoiceView.totalExcludingTax'), value: numberToPriceString(selectedInvoice?.total_excluding_tax) },
        { label: i18next.t('InvoiceView.tax'), value: numberToPriceString(selectedInvoice?.tax) },
        { label: i18next.t('InvoiceView.total'), value: numberToPriceString(selectedInvoice?.total) },
        { label: i18next.t('InvoiceView.amountPaid'), value: numberToPriceString(selectedInvoice?.amount_paid) },
        { label: i18next.t('InvoiceView.Customer'), value: `${selectedInvoice?.customer?.first_name ?? ''} ${selectedInvoice?.customer?.last_name ?? ''}` },
        { label: i18next.t('InvoiceView.status'), value: selectedInvoice?.status },
        { label: i18next.t('InvoiceView.email'), value: selectedInvoice?.customer?.email ?? '' },
        { label: i18next.t('InvoiceView.phone'), value: selectedInvoice?.customer?.phone ?? '' }
    ];

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("InvoiceView.title")} />
            <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column', p: 2 }}>
                <Box sx={{ display: 'flex', pt: 1, pb: 1 }}>
                    <DatePicker label={i18next.t('InvoiceView.fromDate')} slotProps={{ textField: { size: 'small' } }}
                        format='YYYY-MM-DD' onChange={(newValue: any) => setFromDate(newValue.toDate())} value={moment(fromDate)} />
                    <DatePicker label={i18next.t('InvoiceView.toDate')} sx={{ ml: 2 }} slotProps={{ textField: { size: 'small' } }}
                        format='YYYY-MM-DD' onChange={(newValue: any) => setToDate(newValue.toDate())} value={moment(toDate)} />
                    <Box sx={{ flexGrow: 1 }}></Box>
                    <Button variant='contained' sx={{ ml: 1 }} onClick={handleSearch}><RefreshIcon /></Button>
                </Box>
                <Box id="myGrid" component='div' ref={contentRef} className="ag-theme-quartz" sx={{ flexGrow: 1 }}>
                    <AgGridReact
                        ref={gridRef}
                        rowData={invoices}
                        columnDefs={colDefs}
                        rowSelection={{
                            mode: 'singleRow',
                            checkboxes: false,
                            enableClickSelection: true,
                        }}
                        onRowDoubleClicked={handleDoubleClicked}
                    />
                </Box>
            </Box >
            <Dialog open={selectedInvoice ? true : false} onClose={() => setSelectedInvoice(null)} maxWidth="lg" fullWidth={true}>
                <DialogContent>
                    {selectedInvoice &&
                        <>
                            <Grid container spacing={2} sx={{ p: 1 }}>
                                {fields.map((field) => (
                                    <Grid size={{ xs: 12, sm: 6 }} key={field.label}>
                                        <Typography variant="subtitle2" color="textSecondary">
                                            {field.label}
                                        </Typography>
                                        <Typography variant="body1">{field.value}</Typography>
                                    </Grid>
                                ))}
                            </Grid>
                            <Card sx={{ p: 2, mt: 2, mb: 2 }}>
                                <InvoiceDetails invoice={selectedInvoice} canEdit={false} />
                                <PaymentDetails invoice={selectedInvoice} onRefund={handleSearch} />
                            </Card></>
                    }
                </DialogContent>

            </Dialog>
        </Box >
    )

}

export default InvoiceView

