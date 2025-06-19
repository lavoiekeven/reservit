import { Box, Button, useTheme } from '@mui/material';
import React, { useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import { Reservation } from '../../../../types/Reservation';

import dayjs, { Dayjs } from 'dayjs';
import Timeline, { CustomMarker, DateHeader, Id, SidebarHeader, TimelineHeaders, TimelineMarkers } from 'r365-upgraded-react-calendar-timeline-v2';

import 'react-calendar-timeline/styles.css';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';
import ReservationEditorModal from './ReservationEditorModal';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import RefreshIcon from '@mui/icons-material/Refresh';

import './style.css';



interface TimeLineViewData {
    resources: Resource[],

}

interface ReservationTimelineViewProps {
    selectedResourceType: ResourceType | null,
    pricingModels: PricingModel[]
}

interface ReservationEditorState {
    open: boolean,
    editReservation?: Reservation | null,
    defaultResourceId?: string | null,
    defaultStartDate?: Date | null
}

function ReservationTimelineView(props: ReservationTimelineViewProps) {
    const theme = useTheme();
    const notify = useNotify();

    const [reservationEditor, setReservationEditor] = useState<ReservationEditorState | null>(null);

    const [visibleTime, setVisibleTime] = useState<{ start: Dayjs, end: Dayjs }>({ start: dayjs().startOf("month"), end: dayjs().endOf("month") });
    const [timeLineData, setTimeLineData] = useState<{ items: any[], groups: any[] }>({ items: [], groups: [] });

    const [data, setData] = useState<TimeLineViewData>({ resources: [] });

    useEffect(() => {

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSearch = () => {
        if (data.resources.length) {
            request().get('/api/reservation', { params: { resource_type_id: data.resources[0].resource_type_id } }).then((res) => {
                const groups = data.resources.map(item => { return { id: item.id, title: item.name } });
                groups.sort((a, b) => a.title.localeCompare(b.title));
                const items = res.data.map((reservation: Reservation) => {
                    let name = 'À définir';
                    if (reservation.customer) {
                        if (typeof (reservation.customer) == "string")
                            name = reservation.customer;
                        else
                            name = reservation.customer.first_name + ' ' + reservation.customer.last_name;
                    }

                    let color = '#95DDF8'
                    switch (reservation.payment_status) {
                        case 'paid':
                            color = '#98ffac'
                            break;
                    }

                    let item = {
                        id: reservation.id,
                        group: reservation.resource_id,
                        title: name,
                        start_time: dayjs(reservation.start_date).toDate().valueOf(),
                        end_time: dayjs(reservation.end_date).toDate().valueOf(),
                        bgColor: color,
                        data: reservation
                    }

                    //For a better display of the camping field
                    if (props.selectedResourceType?.alias === 'campingField') {
                        item.start_time = dayjs(item.start_time).add(12, 'hours').toDate().valueOf();
                        item.end_time = dayjs(item.end_time).add(12, 'hours').toDate().valueOf();
                    }

                    return item;
                })

                setTimeLineData({ groups, items });
            }).catch((_err) => {
                setTimeLineData({ groups: [], items: [] });
            });
        }
    }

    const handleAddReservation = () => {
        setReservationEditor({ open: true });
    }

    const handleThisMonth = () => {
        let start = dayjs().startOf("month");
        let end = dayjs(start).endOf("month");
        setVisibleTime({ start, end });
    }
    const handlePreviousMonth = () => {
        let start = dayjs(visibleTime.start).subtract(1, 'month');
        let end = dayjs(start).endOf("month");
        setVisibleTime({ start, end });
    }

    const handleNextMonth = () => {
        let start = dayjs(visibleTime.start).add(1, 'month');
        let end = dayjs(start).endOf("month");
        setVisibleTime({ start, end });
    }

    useEffect(() => {
        if (data.resources.length)
            handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.resources]);

    useEffect(() => {
        if (props.selectedResourceType) {
            request().get('/api/resource', { params: { resource_type_id: props.selectedResourceType.id } }).then((res) => {
                setData((oldData) => {
                    return {
                        ...oldData,
                        resources: res.data,
                    };
                });
            }).catch((_err) => {
                setTimeLineData({ groups: [], items: [] });
            });
        }
        else
            setTimeLineData({ groups: [], items: [] });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.selectedResourceType]);

    const handleReservationDoubleClick = (itemId: Id, _e: React.SyntheticEvent, _time: number) => {
        request().get('/api/reservation/' + itemId, {}).then((res) => {
            setReservationEditor({ open: true, editReservation: res.data });
        }).catch((_err) => {
            setTimeLineData({ groups: [], items: [] });
        });
    }

    const handleCalendarDateClick = (groupId: Id, _time: number, _e: React.SyntheticEvent) => {
        let date = new Date(_time);
        setReservationEditor({ open: true, defaultResourceId: groupId as string, defaultStartDate: date });
    }

    return (
        <Box>
            <Box sx={{ display: 'flex', pt: 1, pb: 1 }}>
                <Button variant='outlined' sx={{ mr: 1 }} onClick={handlePreviousMonth}><ArrowBackIcon /></Button>
                <Button variant='contained' sx={{ mr: 1 }} onClick={handleThisMonth}>{"Aujourd'hui"}</Button>
                <Button variant='outlined' sx={{ mr: 1 }} onClick={handleNextMonth}><ArrowForwardIcon /></Button>
                <Box sx={{ flexGrow: 1 }}></Box>
                <Button variant='outlined' color='primary' onClick={handleAddReservation}><Trans i18nKey='Buttons.addReservation' /></Button>
                <Button variant='contained' sx={{ ml: 1 }} onClick={handleSearch}><RefreshIcon /></Button>
            </Box>
            <Timeline
                visibleTimeStart={visibleTime.start.toDate().valueOf()}
                visibleTimeEnd={visibleTime.end.toDate().valueOf()}
                canMove={false} canResize={false} stackItems itemTouchSendsClick={false}
                onItemDoubleClick={handleReservationDoubleClick}
                onCanvasDoubleClick={handleCalendarDateClick}
                groups={timeLineData.groups}
                items={timeLineData.items}
                resizableCanvas={false}
            >
                <TimelineHeaders className={reservationEditor?.open === true ? 'not_sticky' : "sticky"}>
                    <SidebarHeader>
                        {({ getRootProps }) => {
                            return <div {...getRootProps()}></div>;
                        }}
                    </SidebarHeader>
                    <DateHeader unit="primaryHeader" />
                    <DateHeader />
                </TimelineHeaders>
                <TimelineMarkers>
                    <CustomMarker date={dayjs().toDate().valueOf()}>
                        {/* custom renderer for this marker */}
                        {({ styles }) => {
                            const customStyles = {
                                ...styles,
                                backgroundColor: 'lightgreen',
                                width: '10px'
                            }
                            return <div style={customStyles} />
                        }}
                    </CustomMarker>
                </TimelineMarkers>
            </Timeline>
            <ReservationEditorModal open={reservationEditor?.open} editReservation={reservationEditor?.editReservation}
                defaultResourceId={reservationEditor?.defaultResourceId} defaultStartDate={reservationEditor?.defaultStartDate}
                resourceTypes={props.selectedResourceType ? [props.selectedResourceType] : []} sellingModels={props.pricingModels}
                onAbort={() => { setReservationEditor(null); handleSearch(); }} onSave={() => {
                    setReservationEditor(null);
                    handleSearch();
                }} />
        </Box>
    )
}

export default ReservationTimelineView

