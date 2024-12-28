import { Box, Button, MenuItem, TextField, useTheme } from '@mui/material';
import i18next from 'i18next';
import React, { useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import { Reservation } from '../../../../types/Reservation';
import Header from '../../../Header';

import moment, { Moment } from 'moment';
import Timeline, { CustomMarker, Id, ReactCalendarItemRendererProps, TimelineMarkers, TodayMarker } from 'react-calendar-timeline';
import 'react-calendar-timeline/styles.css';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';
import ReservationEditorModal from './ReservationEditorModal';

interface ReservationViewData {
    resourceTypes: ResourceType[],
    selectedResourceType: ResourceType | null,
    resources: Resource[],
    pricingModels: PricingModel[]
}

function ReservationView() {
    const theme = useTheme();
    const notify = useNotify();

    const [openReservationEditor, setOpenReservationEditor] = useState(false);
    const [editReservation, setEditReservation] = useState<Reservation | null>(null);

    const [visibleTime, setVisibleTime] = useState<{ start: Moment, end: Moment }>({ start: moment().startOf("month"), end: moment().endOf("month") });
    const [timeLineData, setTimeLineData] = useState<{ items: any[], groups: any[] }>({ items: [], groups: [] });

    const [data, setData] = useState<ReservationViewData>({ resourceTypes: [], selectedResourceType: null, resources: [], pricingModels: [] });

    useEffect(() => {
        request().get('/api/resourcetype', { params: {} }).then((res) => {

            setData((oldData) => {
                return {
                    ...oldData,
                    resourceTypes: res.data,
                    selectedResourceType: res.data.length ? res.data[0] : null,
                };
            });
        }).catch((err) => {
            setData((oldData) => {
                return {
                    ...oldData,
                    resourceTypes: [],
                    selectedResourceType: null,
                };
            });
        });

        request().get('/api/sellingmodel', { params: {} }).then((res) => {
            setData((oldData) => {
                return {
                    ...oldData,
                    pricingModels: res.data,
                };
            });
        }).catch((err) => {
            setData((oldData) => {
                return {
                    ...oldData,
                    pricingModels: [],
                };
            });
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSearch = () => {
        if (data.resources.length) {
            request().get('/api/reservation', { params: { resource_type_id: data.resources[0].resource_type_id } }).then((res) => {
                const groups = data.resources.map(item => { return { id: item.id, title: item.name } });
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

                    return {
                        id: reservation.id,
                        group: reservation.resource_id,
                        title: name,
                        start_time: moment(reservation.start_date),
                        end_time: moment(reservation.end_date),
                        bgColor: color,
                        data: reservation
                    }
                })

                setTimeLineData({ groups, items });
            }).catch((err) => {
                setTimeLineData({ groups: [], items: [] });
            });
        }
    }

    const handleFindReservation = () => {
    }

    const handleAddReservation = () => {
        setEditReservation(null);
        setOpenReservationEditor(true);
    }

    const handleThisMonth = () => {
        let start = moment().startOf("month");
        let end = moment(start).endOf("month");
        setVisibleTime({ start, end });
    }
    const handlePreviousMonth = () => {
        let start = moment(visibleTime.start).subtract(1, 'month');
        let end = moment(start).endOf("month");
        setVisibleTime({ start, end });
    }

    const handleNextMonth = () => {
        let start = moment(visibleTime.start).add(1, 'month');
        let end = moment(start).endOf("month");
        setVisibleTime({ start, end });
    }

    useEffect(() => {
        if (data.resources.length)
            handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.selectedResourceType, visibleTime, data.resources]);

    const handleTypeChange = (event: any) => {
        if (data.resourceTypes) {
            let resourceType = data.resourceTypes.find(item => item.id === event.target.value);

            setData((oldData) => {
                return {
                    ...oldData,
                    selectedResourceType: resourceType ?? null,
                };
            });

            if (resourceType) {
                request().get('/api/resource', { params: { resource_type_id: resourceType.id } }).then((res) => {
                    setData((oldData) => {
                        return {
                            ...oldData,
                            resources: res.data,
                        };
                    });
                }).catch((err) => {
                    setTimeLineData({ groups: [], items: [] });
                });
            }
            else
                setTimeLineData({ groups: [], items: [] });
        }
    }

    const handleItemDoubleClick = (itemId: Id, e: React.SyntheticEvent, time: number) => {
        request().get('/api/reservation/' + itemId, {}).then((res) => {
            setEditReservation(res.data);
            setOpenReservationEditor(true);
        }).catch((err) => {
            setTimeLineData({ groups: [], items: [] });
        });
    }

    const selectedResourceTypeId = data.selectedResourceType?.id?.toString();

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ReservationView.title")} >
                <Button sx={{ mr: 1 }} variant='contained' color='primary' onClick={handleFindReservation}><Trans i18nKey='buttons.search' /></Button>
                <Button variant='outlined' color='primary' onClick={handleAddReservation}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <Box sx={{ p: 1 }}>
                <TextField name="resource_type_id" value={selectedResourceTypeId} label={i18next.t('ManageResourceView.resourceType')}
                    onChange={handleTypeChange} select fullWidth size='small'>
                    {data.resourceTypes.map(item => { return <MenuItem key={item.id} value={item.id?.toString()}>{item.name}</MenuItem> })}
                </TextField>
                <Box sx={{ p: 1 }}>
                    <Button variant='outlined' color='secondary' onClick={handlePreviousMonth}>{"< Précédent"}</Button>
                    <Button variant='outlined' color='secondary' onClick={handleThisMonth}>{"Aujourd'hui"}</Button>
                    <Button variant='outlined' color='secondary' onClick={handleNextMonth}>{"Suivant >"}</Button>
                </Box>

                <Timeline
                    visibleTimeStart={visibleTime.start}
                    visibleTimeEnd={visibleTime.end}
                    canMove={false} canResize={false} stackItems itemTouchSendsClick={false}
                    onItemDoubleClick={handleItemDoubleClick}
                    groups={timeLineData.groups}
                    items={timeLineData.items}
                >
                    <TimelineMarkers>
                    </TimelineMarkers>
                </Timeline>
            </Box>
            {<ReservationEditorModal open={openReservationEditor} editReservation={editReservation} resourceTypes={data.resourceTypes} sellingModels={data.pricingModels}
                onAbort={() => { setOpenReservationEditor(false); setEditReservation(null); handleSearch(); }} onSave={() => {
                    setOpenReservationEditor(false);
                    setEditReservation(null); handleSearch();
                }} />
            }
        </Box>
    )
}

export default ReservationView

