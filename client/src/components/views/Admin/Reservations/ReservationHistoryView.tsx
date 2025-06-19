import { Box, Button, useTheme } from '@mui/material';
import React, { useCallback, useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import { Reservation } from '../../../../types/Reservation';


import 'react-calendar-timeline/styles.css';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';
import ReservationEditorModal from './ReservationEditorModal';

import RefreshIcon from '@mui/icons-material/Refresh';
import PrintIcon from '@mui/icons-material/Print';
import { DatePicker } from '@mui/x-date-pickers';
import { ColDef, GridApi, RowDoubleClickedEvent } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import i18next from 'i18next';
import moment from 'moment';
import { useReactToPrint } from "react-to-print";
import { useRef } from "react";

interface ReservationHistoryView {
    selectedResourceType: ResourceType | null,
    pricingModels: PricingModel[]
}

const printStyles = `
    @page {
      margin: 0; /* Override default margins */
    }
    body {
      padding: 20px; /* Add padding around the entire content */
    }
  `;

function ReservationHistoryView(props: ReservationHistoryView) {
    const theme = useTheme();
    const notify = useNotify();

    const [openReservationEditor, setOpenReservationEditor] = useState(false);
    const [editReservation, setEditReservation] = useState<Reservation | null>(null);

    const [arrivalDate, setArrivalDate] = React.useState<Date>(new Date());
    const [reservations, setReservations] = useState<Reservation[]>([]);

    const [colDefs, setColDefs] = useState<ColDef<Reservation, any>[]>([]);

    const gridRef = useRef<AgGridReact>(null);
    const contentRef = useRef<any>(null);
    const reactToPrintFn = useReactToPrint({ contentRef, pageStyle: printStyles });

    const handleSearch = () => {
        if (props.selectedResourceType) {
            let params: any = { resource_type_id: props.selectedResourceType.id };
            params.creation_date = {
                $lte: moment(arrivalDate).startOf('d').format('YYYY-MM-DD HH:mm:ss'),
                $gte: moment(arrivalDate).subtract(200, 'd').format('YYYY-MM-DD 23:00:00')
            };

            request().get('/api/reservation', { params }).then((res) => {
                let reservations: Reservation[] = res.data;
                reservations = reservations.sort((a, b) => {
                    return moment(a.creation_date).isBefore(moment(b.creation_date)) ? -1 : 1;
                });
                setReservations(reservations);
            }).catch((_err) => {
            });
        }
        setReservations([]);
    }

    const handleAddReservation = () => {
        setEditReservation(null);
        setOpenReservationEditor(true);
    }

    useEffect(() => {
        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.selectedResourceType, arrivalDate]);



    useEffect(() => {

        setColDefs([
            { headerName: i18next.t('ReservationView.creationDate'), valueGetter: p => moment(p.data?.creation_date).format('YYYY-MM-DD') },
            { headerName: i18next.t('ReservationView.resource_name'), valueGetter: p => p.data?.resource?.name },
            { headerName: i18next.t('ReservationView.first_name'), valueGetter: p => p.data?.customer.first_name },
            { headerName: i18next.t('ReservationView.last_name'), valueGetter: p => p.data?.customer.last_name, flex: 1 },
            { headerName: i18next.t('ReservationView.email'), valueGetter: p => p.data?.customer.email, width: 210 },
            { headerName: i18next.t('ReservationView.phone'), valueGetter: p => p.data?.customer.phone, width: 210 },
            { headerName: i18next.t('ReservationView.arrivalDate'), valueGetter: p => moment(p.data?.start_date).format('YYYY-MM-DD'), width: 210 },
            { headerName: i18next.t('ReservationView.leavingDate'), valueGetter: p => moment(p.data?.end_date).add(1, 'days').format('YYYY-MM-DD'), width: 210 },
        ]);

        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const handleDoubleClicked = useCallback((event: RowDoubleClickedEvent<Reservation>) => {
        if (event.data) {
            setEditReservation(event.data);
            setOpenReservationEditor(true);
        }
    }, [])

    function setPrinterFriendly(api: GridApi) {
        /*const eGridDiv = document.querySelector<HTMLElement>("#myGrid")! as any;
        eGridDiv.style.width = "";
        eGridDiv.style.height = "";*/
        api.setGridOption("domLayout", "print");
    }

    function setNormal(api: GridApi) {
        /*const eGridDiv = document.querySelector<HTMLElement>("#myGrid")! as any;
        eGridDiv.style.width = "700px";
        eGridDiv.style.height = "200px";*/
        api.setGridOption("domLayout", undefined);
    }

    const handlePrint = useCallback(() => {
        setPrinterFriendly(gridRef.current!.api);
        setTimeout(() => {
            reactToPrintFn();
            setNormal(gridRef.current!.api);
        }, 2000);
    }, [reactToPrintFn]);


    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Box sx={{ display: 'flex', pt: 1, pb: 1 }}>
                <DatePicker label={i18next.t('PublicReservation.arrivalDate')} slotProps={{ textField: { size: 'small' } }}
                    format='YYYY-MM-DD' onChange={(newValue: any) => setArrivalDate(newValue.toDate())} value={moment(arrivalDate)} />
                <Box sx={{ flexGrow: 1 }}></Box>
                <Button variant='outlined' sx={{ mr: 1 }} onClick={handlePrint}><PrintIcon /></Button>
                <Button variant='outlined' color='primary' onClick={handleAddReservation}><Trans i18nKey='Buttons.addReservation' /></Button>
                <Button variant='contained' sx={{ ml: 1 }} onClick={handleSearch}><RefreshIcon /></Button>
            </Box>
            <Box id="myGrid" component='div' ref={contentRef} className="ag-theme-quartz" sx={{ flexGrow: 1 }}>
                <AgGridReact
                    ref={gridRef}
                    rowData={reservations}
                    columnDefs={colDefs}
                    rowSelection={{
                        mode: 'singleRow',
                        checkboxes: false,
                        enableClickSelection: true,
                    }}
                    onRowDoubleClicked={handleDoubleClicked}
                />
            </Box>
            <ReservationEditorModal open={openReservationEditor} editReservation={editReservation} resourceTypes={props.selectedResourceType ? [props.selectedResourceType] : []}
                sellingModels={props.pricingModels}
                onAbort={() => { setOpenReservationEditor(false); setEditReservation(null); handleSearch(); }} onSave={() => {
                    setOpenReservationEditor(false);
                    setEditReservation(null); handleSearch();
                }} />

        </Box >
    )

}

export default ReservationHistoryView

