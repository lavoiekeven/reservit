import { Box, Button, Grid, IconButton, Paper, TextField, Tooltip, useTheme } from '@mui/material'
import React from 'react'
import i18next from 'i18next';
import { useState } from 'react';
import request from '../../../helpers/myAxios'
import Header from '../../Header';
import { IReservation } from '../../../data/IReservation';

import Timeline, { CustomMarker, DateHeader, SidebarHeader, TimelineHeaders, TimelineMarkers, TodayMarker } from 'react-calendar-timeline'
import 'react-calendar-timeline/lib/Timeline.css'
import moment, { Moment } from 'moment'
import { Trans } from 'react-i18next';
import ReservationEditorModal from './ReservationEditorModal';
import { makeStyles } from '../../hooks/makeStyles';
import { useNotify } from '../../Notify/NotifyProvider';

const maxViewWidth = 1200;
var doit: any;

const useStyles = makeStyles()((theme) => ({

    headerButtons: {
        marginLeft: '4px',
        marginRight: '4px'
    },
}));

interface ReservationViewProps {
}

interface ReservationViewProps {
}

function ReservationView(props: ReservationViewProps) {
    const { classes } = useStyles();
    const theme = useTheme();
    const notify = useNotify();

    const [openReservationEditor, setOpenReservationEditor] = useState(false);
    const [editReservation, setEditReservation] = useState<IReservation | null>(null);

    const initialFilter: any = { firstName: '', lastName: '', email: '', username: '' }
    const [filter, setFilter] = useState<any>(initialFilter);
    const [visibleTime, setVisibleTime] = useState<{ start: Moment, end: Moment }>({ start: moment().startOf("month"), end: moment().endOf("month") });

    const [timeLineData, setTimeLineData] = useState<{ items: any[], groups: any[] }>({ items: [], groups: [] });

    /*const groups = [{ id: 1, title: 'group 1' }, { id: 2, title: 'group 2' }]

    const items = [
        {
            id: 1,
            group: 1,
            title: 'item 1',
            start_time: moment(),
            end_time: moment().add(1, 'hour')
        },
        {
            id: 2,
            group: 2,
            title: 'item 2',
            start_time: moment().add(-0.5, 'hour'),
            end_time: moment().add(0.5, 'hour')
        },
        {
            id: 3,
            group: 1,
            title: 'item 3',
            start_time: moment().add(2, 'hour'),
            end_time: moment().add(3, 'hour')
        }
    ]*/

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/reservation', { params: params }).then((res) => {
            //res.data;
        }).catch((err) => {
            if (err.response && err.response.status === 404) {
                setTimeLineData({ items: [], groups: [] });
            }
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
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

    const handleTimeChange = (visibleTimeStart: number, visibleTimeEnd: number, updateScrollCanvas: (start: number, end: number) => void) => {

    }

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ReservationView.title")} >
                <Button sx={{ mr: 1 }} variant='contained' color='primary' onClick={handleFindReservation}><Trans i18nKey='buttons.search' /></Button>
                <Button variant='outlined' color='primary' onClick={handleAddReservation}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <Box sx={{ p: 1 }}>
                <Box sx={{ p: 1 }}>
                    <Button variant='outlined' color='secondary' onClick={handlePreviousMonth}>{"< Précédent"}</Button>
                    <Button variant='outlined' color='secondary' onClick={handleThisMonth}>{"Aujourd'hui"}</Button>
                    <Button variant='outlined' color='secondary' onClick={handleNextMonth}>{"Suivant >"}</Button>
                </Box>

                <Timeline visibleTimeStart={visibleTime.start} visibleTimeEnd={visibleTime.end}
                    canMove={false} canResize={false} stackItems itemTouchSendsClick={false} onTimeChange={handleTimeChange}
                    groups={timeLineData.groups} items={timeLineData.items}
                    minZoom={24 * 60 * 60 * 1000} maxZoom={60 * 24 * 60 * 60 * 1000}
                >
                    <TimelineHeaders style={{ backgroundColor: theme.palette.primary.main }}>
                        <DateHeader style={{ ...theme.typography.h1 }} unit="primaryHeader" />
                        <DateHeader style={{ ...theme.typography.h2, color: "#000000" }} unit="day" labelFormat="D" />
                    </TimelineHeaders>
                    <TimelineMarkers>
                        <CustomMarker date={Date.now()}>
                            {({ styles, date }) => {
                                const customStyles = {
                                    ...styles,
                                    backgroundColor: 'red',
                                    width: '4px'
                                }
                                return <div style={customStyles} />
                            }}
                        </CustomMarker>
                    </TimelineMarkers>
                </Timeline>
            </Box>
            <ReservationEditorModal open={openReservationEditor} editReservation={editReservation} onAbort={() => { setOpenReservationEditor(false); }} onSave={() => { setOpenReservationEditor(false); handleSearch(); }} />
        </Box>
    )
}

export default ReservationView

