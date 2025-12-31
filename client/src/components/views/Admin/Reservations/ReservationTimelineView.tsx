import RefreshIcon from '@mui/icons-material/Refresh';
import { Box, Button, useMediaQuery, useTheme } from '@mui/material';
import { loadCldr } from '@syncfusion/ej2-base';
import frGregorian from '@syncfusion/ej2-cldr-data/main/fr-CH/ca-gregorian.json';
import frNumberData from '@syncfusion/ej2-cldr-data/main/fr-CH/numbers.json';
import frtimeZoneData from '@syncfusion/ej2-cldr-data/main/fr-CH/timeZoneNames.json';
import frNumberingSystem from '@syncfusion/ej2-cldr-data/supplemental/numberingSystems.json';
import { Agenda, DragAndDrop, EventClickArgs, EventRenderedArgs, Inject, Resize, ResourceDirective, ResourcesDirective, ScheduleComponent, TimelineMonth, TimelineViews, ViewDirective, ViewsDirective } from '@syncfusion/ej2-react-schedule';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import { PricingModel } from '../../../../types/PricingModel';
import { Reservation } from '../../../../types/Reservation';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useLoading } from '../../../hooks/LoadingProvider';
import { useNotify } from '../../../hooks/NotifyProvider';
import './style.css';
import './SyncFusionSchedulerStyle.css';
loadCldr(frNumberData, frtimeZoneData, frGregorian, frNumberingSystem);

interface TimelineGroupingProps {
    scheduleObj: any,
    calendarEvents: any[],
    calendarResources: any[],
    eventClick?: (args: EventClickArgs) => void,
    eventDoubleClick?: (args: EventClickArgs) => void,
    cellClick?: (args: EventClickArgs) => void,
    cellDoubleClick?: (args: EventClickArgs) => void,
}

const TimelineGrouping = (props: TimelineGroupingProps) => {


    const onEventRendered = (args: EventRenderedArgs) => {
        const categoryColor = args.data.bgColor;
        args.element.style.backgroundColor = categoryColor;
    }

    const workDays = [0, 1, 2, 3, 4, 5];
    return (<Box sx={{ flexGrow: 1, minWidth: 601 }}>
        <ScheduleComponent ref={props.scheduleObj} enableAdaptiveUI={false} cssClass='timeline-resource-grouping' width='auto' height='100%'
            selectedDate={new Date()} locale='fr-CH'
            currentView='TimelineMonth' dateFormat="yyyy-MM-dd" workDays={workDays}
            eventSettings={{ dataSource: props.calendarEvents, enableMaxHeight: true, spannedEventPlacement: 'TimeSlot' }}
            eventClick={props.eventClick ?? ((args) => { args.cancel = true; })}
            eventDoubleClick={props.eventDoubleClick}
            cellClick={props.cellClick ?? ((args) => { args.cancel = true; })}
            cellDoubleClick={props.cellDoubleClick}
            eventRendered={onEventRendered}
            renderCell={(args) => {
                if ((args.elementType === "monthCells" || args.elementType === "workCells") && args.date) {
                    const cellDate = new Date(args.date.getTime());
                    const date = new Date(cellDate.setHours(0, 0, 0));
                    if (date.getTime() === new Date().setHours(0, 0, 0, 0)) {
                        args.element.classList.add('current-date');
                    }
                }
            }}
            rowAutoHeight={true}
            group={{ enableCompactView: false, resources: ['Categories'], }}>
            <ResourcesDirective>
                <ResourceDirective field='TaskId' title='Category' name='Categories' allowMultiple={true} dataSource={props.calendarResources}
                    textField='text' idField='id' groupIDField='groupId' />
            </ResourcesDirective>
            <ViewsDirective>
                <ViewDirective option='TimelineMonth' />
                <ViewDirective option='Agenda' />
            </ViewsDirective>
            <Inject services={[TimelineViews, TimelineMonth, Agenda, Resize, DragAndDrop]} />
        </ScheduleComponent>
    </Box>);
};

interface ReservationTimelineViewProps {
    selectedResourceType: ResourceType | null,
    pricingModels: PricingModel[],
    onEditReservation?: (reservation: Reservation, defaultResourceId?: string, defaultStartDate?: Date | null) => void,
    forceRedraw: number
}

function ReservationTimelineView(props: ReservationTimelineViewProps) {
    const theme = useTheme();
    const notify = useNotify();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const [calendarEvents, setCalendarEvents] = useState<Reservation[]>([]);
    const [calendarResources, setCalendarResources] = useState<{ id: string, text: string }[]>([]);

    //const [data, setData] = useState<TimeLineViewData>({ resources: [] });
    const { showLoading, hideLoading } = useLoading();

    const scheduleObj = useRef<ScheduleComponent>(null);

    const handleSearch = () => {

        scheduleObj.current!.refreshEvents();

        if (calendarResources.length) {
            showLoading();

            //TODO/
            /*const dates = scheduleObj.current!.getCurrentViewDates();
            const startDate = dayjs(dates[0]).startOf('day').toISOString();
            const endDate = dayjs(dates[dates.length - 1]).endOf('day').toISOString();*/

            request().get('/api/reservation', { params: {} }).then((res) => {
                /*const resourceItems = calendarResources.map(item => { return { id: item.id, text: item.text } });
                resourceItems.sort((a, b) => a.text.localeCompare(b.text));*/
                const items = res.data.map((reservation: Reservation) => {
                    let name = 'À définir';
                    if (reservation.customer) {
                        if (typeof (reservation.customer) == "string")
                            name = reservation.customer;
                        else
                            name = reservation.customer.first_name + ' ' + reservation.customer.last_name;
                    }

                    let bgColor = '#95DDF8';

                    switch (reservation.status) {
                        case 'confirmed':
                            switch (reservation?.invoice?.status) {
                                case 'paid':
                                    bgColor = '#00a321ff'
                                    break;
                                case 'unpaid':
                                    bgColor = '#cc5500ff'
                                    break;
                                default:
                                    bgColor = '#d40707ff'
                                    break;
                            }
                            break;
                        case 'checked_in':
                            bgColor = '#1162ccff'
                            break;
                        case 'checked_out':
                            bgColor = '#490b8fff'
                            break;
                        case 'completed':
                            bgColor = '#696969ff'
                            break;
                        case 'canceled':
                            bgColor = '#2e0101ff'
                            break;
                    }

                    const item = {
                        "Id": reservation.id,
                        "Subject": name,
                        "StartTime": dayjs(reservation.start_date).toISOString(),
                        "EndTime": dayjs(reservation.end_date).toISOString(),
                        "IsAllDay": false,
                        "ProjectId": reservation.resource_type_id,
                        "TaskId": reservation.resource_id,
                        "bgColor": bgColor
                    }

                    //For a better display of the camping field
                    if (props.selectedResourceType?.alias === 'campingField') {
                        item.StartTime = dayjs(item.StartTime).add(12, 'hours').toISOString();
                        item.EndTime = dayjs(item.EndTime).add(12, 'hours').toISOString();
                    }

                    return item;
                })

                setCalendarEvents(items);
                scheduleObj.current!.eventSettings.dataSource = items;
            }).catch((_err) => {
                setCalendarEvents([]);
            }).finally(() => {
                hideLoading();
            });
        }
    }

    useEffect(() => {
        if (calendarResources.length)
            handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [calendarResources, props.forceRedraw]);

    useEffect(() => {
        const filter: any = {};
        if (props.selectedResourceType)
            filter.resource_type_id = props.selectedResourceType.id;

        request().get('/api/resource', { params: filter }).then((res) => {

            let resources = res.data.map((resource: Resource) => {
                return { id: resource.id, text: resource.name };
            });
            resources = resources.sort((a: any, b: any) => a.text.localeCompare(b.text));
            setCalendarResources(resources);
        }).catch((_err) => {
            setCalendarResources([]);
        });
    }, [props.selectedResourceType]);

    const handleReservationDoubleClick = (args: EventClickArgs) => {
        args.cancel = true;
        request().get('/api/reservation/' + (args.event as any).Id, {}).then((res) => {
            props.onEditReservation?.(res.data);
        }).catch((_err) => {
            setCalendarEvents([]);
        });
    }

    const handleCellDateClick = (args: any) => {
        args.cancel = true;
        const resourceId = calendarResources[args.groupIndex].id;
        const date = dayjs(args.startTime).toDate();
        props.onEditReservation?.({} as Reservation, resourceId as string, date);
    }

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Box sx={{ display: 'flex', pt: 1, pb: 1 }}>
                <Box sx={{ flexGrow: 1 }}></Box>
                <Button variant='contained' sx={{ ml: 1 }} onClick={handleSearch}><RefreshIcon /></Button>
            </Box>
            <TimelineGrouping
                scheduleObj={scheduleObj}
                calendarEvents={calendarEvents}
                calendarResources={calendarResources}
                eventClick={isMobile ? handleReservationDoubleClick : undefined}
                eventDoubleClick={handleReservationDoubleClick}
                cellClick={isMobile ? handleCellDateClick : undefined}
                cellDoubleClick={handleCellDateClick} />
        </Box>
    )
}

export default ReservationTimelineView

