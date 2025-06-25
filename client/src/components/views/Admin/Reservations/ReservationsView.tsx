import { Box, MenuItem, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import i18next from 'i18next';
import React, { useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import Header from '../../../Header';


import 'react-calendar-timeline/styles.css';
import { ResourceType } from '../../../../types/Resource';

import ReservationTimelineView from './ReservationTimelineView';
import ReservationCheckInView from './ReservationCheckInView';
import { PricingModel } from '../../../../types/PricingModel';
import ReservationHistoryView from './ReservationHistoryView';



interface ReservationViewData {
    resourceTypes: ResourceType[],
    selectedResourceType: ResourceType | null,
    pricingModels: PricingModel[]
}

function ReservationView() {

    const [currentView, setCurrentView] = React.useState<'calendar' | 'checkin' | 'checkout' | 'history'>('calendar');
    const [data, setData] = useState<ReservationViewData>({ resourceTypes: [], selectedResourceType: null, pricingModels: [] });

    useEffect(() => {
        request().get('/api/resourcetype', { params: {} }).then((res) => {

            setData((oldData) => {
                return {
                    ...oldData,
                    resourceTypes: res.data,
                    selectedResourceType: res.data.length ? res.data[0] : null,
                };
            });
        }).catch((_err) => {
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
        }).catch((_err) => {
            setData((oldData) => {
                return {
                    ...oldData,
                    pricingModels: [],
                };
            });
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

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

    const selectedResourceTypeId = data.selectedResourceType?.id ?? '';

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ReservationView.title")} />
            <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column', p: 1 }}>
                <Box sx={{ display: 'flex', pb: 1, width: '100%' }}>
                    <TextField name="resource_type_id" value={selectedResourceTypeId} label={i18next.t('ManageResourceView.resourceType')}
                        onChange={handleTypeChange} select size='small' sx={{ width: 400 }}>
                        {<MenuItem key={'empty'} value={''}>{i18next.t('ManageResourceView.all')}</MenuItem>}
                        {data.resourceTypes.map(item => { return <MenuItem key={item.id} value={item.id?.toString()}>{item.name}</MenuItem> })}
                    </TextField>
                    <Box style={{ flexGrow: 1 }} />
                    <Box sx={{ display: 'flex', pb: 1, justifyContent: 'flex-end' }}>
                        <ToggleButtonGroup
                            color="primary"
                            value={currentView}
                            exclusive
                            onChange={(_event, value) => setCurrentView(value)}
                            aria-label="Platform"
                            size='small'>
                            <ToggleButton value="calendar">{i18next.t("ReservationView.calendarView")}</ToggleButton>
                            <ToggleButton value="checkin">{i18next.t("ReservationView.checkInView")}</ToggleButton>
                            <ToggleButton value="checkout">{i18next.t("ReservationView.checkOutView")}</ToggleButton>
                            <ToggleButton value="history">{i18next.t("ReservationView.historyView")}</ToggleButton>
                        </ToggleButtonGroup>
                    </Box>
                </Box>
                {currentView === 'calendar' &&
                    <ReservationTimelineView selectedResourceType={data.selectedResourceType} pricingModels={data.pricingModels} />
                }
                {(currentView === 'checkin' || currentView === 'checkout') &&
                    <ReservationCheckInView selectedResourceType={data.selectedResourceType} pricingModels={data.pricingModels} type={currentView} />
                }
                {currentView === 'history' &&
                    <ReservationHistoryView selectedResourceType={data.selectedResourceType} pricingModels={data.pricingModels} />
                }

            </Box>
        </Box >
    )
}

export default ReservationView

