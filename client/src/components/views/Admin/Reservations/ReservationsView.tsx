import { Box, Button, MenuItem, TextField, useTheme } from '@mui/material';
import i18next from 'i18next';
import React, { useCallback, useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import { Reservation } from '../../../../types/Reservation';
import Header from '../../../Header';

import dayjs, { Dayjs } from 'dayjs'
import Timeline, { CustomMarker, Id, TimelineMarkers, TodayMarker } from 'r365-upgraded-react-calendar-timeline-v2';

import 'react-calendar-timeline/styles.css';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';
import ReservationEditorModal from './ReservationEditorModal';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import RefreshIcon from '@mui/icons-material/Refresh';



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

    const [visibleTime, setVisibleTime] = useState<{ start: Dayjs, end: Dayjs }>({ start: dayjs().startOf("month"), end: dayjs().endOf("month") });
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
                    if (data.selectedResourceType?.alias === 'campingField') {
                        item.start_time = dayjs(item.start_time).add(12, 'hours').toDate().valueOf();
                        item.end_time = dayjs(item.end_time).add(12, 'hours').toDate().valueOf();
                    }

                    return item;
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
        if (data.selectedResourceType) {
            request().get('/api/resource', { params: { resource_type_id: data.selectedResourceType.id } }).then((res) => {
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.selectedResourceType]);

    const handleTypeChange = (event: any) => {
        if (data.resourceTypes) {
            let resourceType = data.resourceTypes.find(item => item.id === event.target.value);

            setData((oldData) => {
                return {
                    ...oldData,
                    selectedResourceType: resourceType ?? null,
                };
            });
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

    const selectedResourceTypeId = data.selectedResourceType?.id ?? '';

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ReservationView.title")} >
                {/*<Button sx={{ mr: 1 }} variant='contained' color='primary' onClick={handleFindReservation}><Trans i18nKey='Buttons.search' /></Button>*/}
                <Button variant='outlined' color='primary' onClick={handleAddReservation}><Trans i18nKey='Buttons.add' /></Button>
            </Header>
            <Box sx={{ p: 1 }}>
                <TextField name="resource_type_id" value={selectedResourceTypeId} label={i18next.t('ManageResourceView.resourceType')}
                    onChange={handleTypeChange} select fullWidth size='small'>
                    {<MenuItem key={'empty'} value={''}>N/A</MenuItem>}
                    {data.resourceTypes.map(item => { return <MenuItem key={item.id} value={item.id?.toString()}>{item.name}</MenuItem> })}
                </TextField>
                <Box sx={{ display: 'flex', pt: 1, pb: 1 }}>
                    <Button variant='outlined' sx={{ mr: 1, height: 30 }} onClick={handlePreviousMonth}><ArrowBackIcon /></Button>
                    <Button variant='contained' sx={{ mr: 1, height: 30 }} onClick={handleThisMonth}>{"Aujourd'hui"}</Button>
                    <Button variant='outlined' sx={{ mr: 1, height: 30 }} onClick={handleNextMonth}><ArrowForwardIcon /></Button>
                    <Box sx={{ flexGrow: 1 }}></Box>
                    <Button variant='contained' sx={{ height: 30 }} onClick={handleSearch}><RefreshIcon /></Button>
                </Box>
                <Timeline
                    visibleTimeStart={visibleTime.start.toDate().valueOf()}
                    visibleTimeEnd={visibleTime.end.toDate().valueOf()}
                    canMove={false} canResize={false} stackItems itemTouchSendsClick={false}
                    onItemDoubleClick={handleItemDoubleClick}
                    groups={timeLineData.groups}
                    items={timeLineData.items}
                    resizableCanvas={false}
                >
                    <TimelineMarkers>
                        <CustomMarker date={dayjs().toDate().valueOf()}>
                            {/* custom renderer for this marker */}
                            {({ styles, date }) => {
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

