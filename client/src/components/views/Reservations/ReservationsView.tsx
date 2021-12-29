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

const maxViewWidth = 1200;
var doit: any;

const useStyles = makeStyles()((theme) => ({
    root: {
        margin: 'auto',
        marginTop: '0px'
    },
    headerButtons: {
        marginLeft: '4px',
        marginRight: '4px'
    },
    view: {
        position: 'absolute',
        paddingTop: 150,
        left: '50%',
        transform: 'translate(-50%, 0)',
        height: '100%',
        backgroundColor: 'red'
    },
    header: {
        position: 'fixed'
    },
    searchGrid: {
        width: maxViewWidth,
        padding: 10
    },
    search: {
        display: 'flex',
        paddingTop: '8px',
        paddingBottom: '8px',
        justifyContent: 'flex-end'
    },
}));

interface ReservationViewProps {
}

function ReservationView(props: ReservationViewProps) {
    const { classes } = useStyles();
    const theme = useTheme();

    const [openReservationEditor, setOpenReservationEditor] = useState(false);
    const [editReservation, setEditReservation] = useState<IReservation | null>(null);

    const initialFilter: any = { firstName: '', lastName: '', email: '', username: '' }
    const [filter, setFilter] = useState<any>(initialFilter);
    const [visibleTime, setVisibleTime] = useState<{ start: Moment, end: Moment }>({ start: moment().startOf("month"), end: moment().endOf("month") });

    const groups = [{ id: 1, title: 'group 1' }, { id: 2, title: 'group 2' }]

    const items = [
        {
            id: 1,
            group: 1,
            title: 'item 1',
            canResize: false,
            start_time: moment(),
            end_time: moment().add(1, 'hour')
        },
        {
            id: 2,
            group: 2,
            title: 'item 2',
            canResize: false,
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
    ]

    /*const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/user', { params: params }).then((res) => {
            setUserRows(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setUserRows([]);
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
    }*/
    const handleAddReservation = () => {
        setEditReservation(null);
        setOpenReservationEditor(true);
    }

    const handleSearch = () => {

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
            <Header title={i18next.t("ReservationView.title")} className={classes.header} >
                <Button className={classes.headerButtons} variant='contained' color='primary' onClick={handleAddReservation}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <Box sx={{ pt: '150px', p: 1, width: '100%' }}>
                <Box sx={{ p: 1 }}>
                    <Button variant='outlined' color='secondary' onClick={handlePreviousMonth}>{"< Précédent"}</Button>
                    <Button variant='outlined' color='secondary' onClick={handleThisMonth}>{"Aujourd'hui"}</Button>
                    <Button variant='outlined' color='secondary' onClick={handleNextMonth}>{"Suivant >"}</Button>
                </Box>

                <Timeline
                    visibleTimeStart={visibleTime.start}
                    visibleTimeEnd={visibleTime.end}
                    canMove={false}
                    canResize={false}
                    stackItems
                    itemTouchSendsClick={false}
                    onTimeChange={handleTimeChange}
                    timeSteps={{
                        second: 10,
                        minute: 0,
                        hour: 0,
                        day: 1,
                        month: 1,
                        year: 1
                    }}
                    groups={groups}
                    items={items}
                    minZoom={24 * 60 * 60 * 1000}
                    maxZoom={60 * 24 * 60 * 60 * 1000}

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

