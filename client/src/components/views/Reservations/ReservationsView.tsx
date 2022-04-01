import { Box, Button, Grid, IconButton, MenuItem, Paper, TextField, Tooltip, useTheme } from '@mui/material'
import React, { useEffect } from 'react'
import i18next from 'i18next';
import { useState } from 'react';
import request from '../../../helpers/myAxios'
import Header from '../../Header';
import { IReservation } from '../../../data/IReservation';

import Timeline, { CustomMarker, DateHeader, Id, SidebarHeader, TimelineHeaders, TimelineMarkers, TodayMarker, ReactCalendarItemRendererProps } from 'react-calendar-timeline'
import 'react-calendar-timeline/lib/Timeline.css'
import moment, { Moment } from 'moment'
import { Trans } from 'react-i18next';
import ReservationEditorModal from './ReservationEditorModal';
import { makeStyles } from '../../hooks/makeStyles';
import { useNotify } from '../../Notify/NotifyProvider';
import { IResource, IResourceType } from '../../../data/IResource';
import { ISellingModel } from '../../../data/ISellingModel';
import ColorHash from 'color-hash';

var colorHash = new ColorHash();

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

    const [selectedResourceType, setSelectedResourceType] = useState<IResourceType | null>(null);
    const [resourceTypes, setResourceTypes] = useState<IResourceType[]>([]);
    const [sellingModels, setSellingModels] = useState<ISellingModel[]>([]);

    const [resources, setResources] = useState<IResource[]>([]);

    useEffect(() => {
        request().get('/resourcetype', { params: {} }).then((res) => {
            setResourceTypes(res.data);
        }).catch((err) => {
            setResourceTypes([]);
        });

        request().get('/sellingmodel', { params: {} }).then((res) => {
            setSellingModels(res.data);
        }).catch((err) => {
            setSellingModels([]);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSearch = () => {
        if (resources.length) {
            request().get('/reservation', { params: { resourceType_id: resources[0].resourceType_id } }).then((res) => {
                const groups = resources.map(item => { return { id: item._id, title: item.name } });
                const items = res.data.map((item: IReservation) => {
                    return {
                        id: item._id,
                        group: item.resource_id,
                        title: item.billingAddress.firstName + ' ' + item.billingAddress.lastName,
                        start_time: moment(item.scheduledDate),
                        end_time: moment(item.scheduledDate).add(item.duration, 'days'),
                        bgColor: colorHash.hex(item.billingAddress.firstName + ' ' + item.billingAddress.lastName),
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
        handleTimeChange(start, end);
    }
    const handlePreviousMonth = () => {
        let start = moment(visibleTime.start).subtract(1, 'month');
        let end = moment(start).endOf("month");
        handleTimeChange(start, end);
    }

    const handleNextMonth = () => {
        let start = moment(visibleTime.start).add(1, 'month');
        let end = moment(start).endOf("month");
        handleTimeChange(start, end);
    }

    const handleTimeChange = (start: Moment, end: Moment) => {
        setVisibleTime({ start, end });
        handleSearch();
    }

    useEffect(() => {
        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resources]);

    const handleTypeChange = (event: any) => {
        let resourceType = resourceTypes.find(item => item._id === event.target.value);
        setSelectedResourceType(resourceType ? resourceType : null);

        if (resourceType) {
            request().get('/resource', { params: { resourceType_id: resourceType._id } }).then((res) => {
                setResources(res.data);
            }).catch((err) => {
                setTimeLineData({ groups: [], items: [] });
            });
        }
        else
            setTimeLineData({ groups: [], items: [] });
    }

    const handleItemDoubleClick = (itemId: Id, e: React.SyntheticEvent, time: number) => {
        request().get('/reservation/' + itemId, {}).then((res) => {
            setEditReservation(res.data);
            setOpenReservationEditor(true);
        }).catch((err) => {
            setTimeLineData({ groups: [], items: [] });
        });
    }

    const itemRenderer = (props: ReactCalendarItemRendererProps<any>) => {
        const { item, itemContext, getItemProps, getResizeProps } = props;
        const { left: leftResizeProps, right: rightResizeProps } = getResizeProps();
        const backgroundColor = itemContext.selected ? "blue" : item.bgColor;
        const borderColor = "black";
        return (
            <div
                {...getItemProps({
                    style: {
                        backgroundColor,
                        color: item.color,
                        borderColor,
                        borderStyle: "solid",
                        borderWidth: 1,
                        borderRadius: 4,
                        borderLeftWidth: itemContext.selected ? 3 : 1,
                        borderRightWidth: itemContext.selected ? 3 : 1
                    },
                    onMouseDown: () => {
                        console.log("on item click", item);
                    }
                })}
            >
                {itemContext.useResizeHandle ? <div {...leftResizeProps} /> : null}

                <div
                    style={{
                        height: itemContext.dimensions.height,
                        overflow: "hidden",
                        paddingLeft: 3,
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                    }}
                >
                    {itemContext.title}
                </div>

                {itemContext.useResizeHandle ? <div {...rightResizeProps} /> : null}
            </div>
        );
    };

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ReservationView.title")} >
                <Button sx={{ mr: 1 }} variant='contained' color='primary' onClick={handleFindReservation}><Trans i18nKey='buttons.search' /></Button>
                <Button variant='outlined' color='primary' onClick={handleAddReservation}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <Box sx={{ p: 1 }}>
                <TextField name="resourceType_id" value={selectedResourceType?._id} label={i18next.t('ManageResourceView.resourceType')}
                    onChange={handleTypeChange} select fullWidth size='small'>
                    {resourceTypes.map(item => { return <MenuItem value={item._id}>{item.name}</MenuItem> })}
                </TextField>
                <Box sx={{ p: 1 }}>
                    <Button variant='outlined' color='secondary' onClick={handlePreviousMonth}>{"< Précédent"}</Button>
                    <Button variant='outlined' color='secondary' onClick={handleThisMonth}>{"Aujourd'hui"}</Button>
                    <Button variant='outlined' color='secondary' onClick={handleNextMonth}>{"Suivant >"}</Button>
                </Box>

                <Timeline visibleTimeStart={visibleTime.start} visibleTimeEnd={visibleTime.end}
                    canMove={false} canResize={false} stackItems itemTouchSendsClick={false} onItemDoubleClick={handleItemDoubleClick}
                    itemRenderer={itemRenderer}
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
            <ReservationEditorModal open={openReservationEditor} editReservation={editReservation} resourceTypes={resourceTypes} sellingModels={sellingModels}
                onAbort={() => { setOpenReservationEditor(false); setEditReservation(null); handleSearch(); }} onSave={() => { setOpenReservationEditor(false); setEditReservation(null); handleSearch(); }} />
        </Box>
    )
}

export default ReservationView

