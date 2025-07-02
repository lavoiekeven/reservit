import { Box, Button, useMediaQuery, useTheme } from '@mui/material';
import React, { useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import { Reservation } from '../../../../types/Reservation';

import dayjs, { Dayjs } from 'dayjs';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';
import ReservationEditorModal from './ReservationEditorModal';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import RefreshIcon from '@mui/icons-material/Refresh';

import './SyncFusionSchedulerStyle.css'
import { TimelineViews, TimelineMonth, Agenda, ScheduleComponent, ViewsDirective, ViewDirective, ResourcesDirective, ResourceDirective, Inject, Resize, DragAndDrop, EventClickArgs } from '@syncfusion/ej2-react-schedule';

import { loadCldr } from '@syncfusion/ej2-base';
import frNumberData from '@syncfusion/ej2-cldr-data/main/fr-CH/numbers.json';
import frtimeZoneData from '@syncfusion/ej2-cldr-data/main/fr-CH/timeZoneNames.json';
import frGregorian from '@syncfusion/ej2-cldr-data/main/fr-CH/ca-gregorian.json';
import frNumberingSystem from '@syncfusion/ej2-cldr-data/supplemental/numberingSystems.json';
loadCldr(frNumberData, frtimeZoneData, frGregorian, frNumberingSystem);

//import { setCulture } from '@syncfusion/ej2-base';
//setCulture('fr-CA');

interface TimelineGroupingProps {
    items: any[],
    resourceTypeItems: any[],
    resourceItems: any[],
    eventClick?: (args: EventClickArgs) => void,
    eventDoubleClick?: (args: EventClickArgs) => void,
    cellClick?: (args: EventClickArgs) => void
    cellDoubleClick?: (args: EventClickArgs) => void
}

const TimelineGrouping = (props: TimelineGroupingProps) => {
    const workDays = [0, 1, 2, 3, 4, 5];
    return (<Box sx={{ flexGrow: 1, minWidth: 601 }}>
        <ScheduleComponent enableAdaptiveUI={false} cssClass='timeline-resource-grouping' width='auto' height='100%' selectedDate={new Date()} locale='fr-CH'
            currentView='TimelineWeek' dateFormat="yyyy-MM-dd" workDays={workDays} eventSettings={{ dataSource: props.items, enableMaxHeight: true }}
            eventClick={props.eventClick ?? ((args) => { args.cancel = true; })}
            eventDoubleClick={props.eventDoubleClick}
            cellClick={props.cellClick ?? ((args) => { args.cancel = true; })}
            cellDoubleClick={props.cellDoubleClick}
            renderCell={(args) => {
                if ((args.elementType === "monthCells" || args.elementType === "workCells") && args.date) {
                    var cellDate = new Date(args.date.getTime());
                    var date = new Date(cellDate.setHours(0, 0, 0));
                    if (date.getTime() === new Date().setHours(0, 0, 0, 0)) {
                        args.element.classList.add('current-date');
                    }
                }
            }}
            rowAutoHeight={true}
            group={{ enableCompactView: false, resources: ['Categories'], }}>
            <ResourcesDirective>
                {/*<ResourceDirective field='ProjectId' title='Choose Project' name='Projects' allowMultiple={false}
                            dataSource={props.resourceTypeItems} textField='text' idField='id' colorField='color' />*/}
                <ResourceDirective field='TaskId' title='Category' name='Categories' allowMultiple={true} dataSource={props.resourceItems}
                    textField='text' idField='id' groupIDField='groupId' colorField='color' />
            </ResourcesDirective>
            <ViewsDirective>
                <ViewDirective option='TimelineMonth' />
                <ViewDirective option='Agenda' />
            </ViewsDirective>
            <Inject services={[TimelineViews, TimelineMonth, Agenda, Resize, DragAndDrop]} />
        </ScheduleComponent>
    </Box>);
};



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
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const [reservationEditor, setReservationEditor] = useState<ReservationEditorState | null>(null);

    const [visibleTime, setVisibleTime] = useState<{ start: Dayjs, end: Dayjs }>({ start: dayjs().startOf("month"), end: dayjs().endOf("month") });
    const [timeLineData, setTimeLineData] = useState<{ items: any[], resourceItems: any[], resourceTypeItems: any[] }>({ items: [], resourceItems: [], resourceTypeItems: [] });

    const [data, setData] = useState<TimeLineViewData>({ resources: [] });

    useEffect(() => {

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSearch = () => {
        if (data.resources.length) {
            request().get('/api/reservation', {
                params: {

                }
            }).then((res) => {
                const resourceItems = data.resources.map(item => { return { id: item.id, text: item.name } });
                resourceItems.sort((a, b) => a.text.localeCompare(b.text));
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
                        "Id": reservation.id,
                        "Subject": name,
                        "StartTime": dayjs(reservation.start_date).toISOString(),
                        "EndTime": dayjs(reservation.end_date).toISOString(),
                        "IsAllDay": false,
                        "ProjectId": reservation.resource_type_id,
                        "TaskId": reservation.resource_id
                    }

                    //For a better display of the camping field
                    if (props.selectedResourceType?.alias === 'campingField') {
                        item.StartTime = dayjs(item.StartTime).add(12, 'hours').toISOString();
                        item.EndTime = dayjs(item.EndTime).add(12, 'hours').toISOString();
                    }

                    return item;
                })

                setTimeLineData({ resourceTypeItems: [], resourceItems, items });
            }).catch((_err) => {
                setTimeLineData({ resourceTypeItems: [], resourceItems: [], items: [] });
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

        const filter: any = {};
        if (props.selectedResourceType)
            filter.resource_type_id = props.selectedResourceType.id;

        request().get('/api/resource', { params: filter }).then((res) => {
            setData((oldData) => {
                return {
                    ...oldData,
                    resources: res.data,
                };
            });
        }).catch((_err) => {
            setTimeLineData({ resourceTypeItems: [], resourceItems: [], items: [] });
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.selectedResourceType]);

    const handleReservationDoubleClick = (args: EventClickArgs) => {
        args.cancel = true;
        request().get('/api/reservation/' + (args.event as any).Id, {}).then((res) => {
            setReservationEditor({ open: true, editReservation: res.data });
        }).catch((_err) => {
            setTimeLineData({ resourceTypeItems: [], resourceItems: [], items: [] });
        });
    }

    const handleCellDateClick = (args: any) => {
        args.cancel = true;
        let resourceId = timeLineData.resourceItems[args.groupIndex].id;
        let date = dayjs(args.startTime).toDate();
        setReservationEditor({ open: true, defaultResourceId: resourceId as string, defaultStartDate: date });
    }

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Box sx={{ display: 'flex', pt: 1, pb: 1 }}>
                <Box sx={{ flexGrow: 1 }}></Box>
                <Button variant='outlined' color='primary' onClick={handleAddReservation}><Trans i18nKey='Buttons.addReservation' /></Button>
                <Button variant='contained' sx={{ ml: 1 }} onClick={handleSearch}><RefreshIcon /></Button>
            </Box>
            <TimelineGrouping items={timeLineData.items} resourceItems={timeLineData.resourceItems}
                resourceTypeItems={timeLineData.resourceTypeItems}
                eventClick={isMobile ? handleReservationDoubleClick : undefined}
                eventDoubleClick={handleReservationDoubleClick}
                cellClick={isMobile ? handleCellDateClick : undefined}
                cellDoubleClick={handleCellDateClick} />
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

