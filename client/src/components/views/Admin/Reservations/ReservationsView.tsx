import { Box, MenuItem, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import i18next from 'i18next';
import React, { useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import Header from '../../../Header';

import { ResourceType } from '../../../../types/Resource';

import ReservationTimelineView from './ReservationTimelineView';
import ReservationCheckInView from './ReservationCheckInView';
import { PricingModel } from '../../../../types/PricingModel';
import ReservationHistoryView from './ReservationHistoryView';



interface ReservationViewData {
    loading: boolean,
    resourceTypes: ResourceType[],
    selectedResourceType: ResourceType | null,
    pricingModels: PricingModel[]
}

function ReservationView() {

    const [currentView, setCurrentView] = React.useState<'calendar' | 'checkin' | 'checkout' | 'history'>('calendar');
    const [data, setData] = useState<ReservationViewData>({ loading: true, resourceTypes: [], selectedResourceType: null, pricingModels: [] });

    useEffect(() => {
        request().get('/api/resourcetype', { params: {} }).then((res) => {
            const resourceTypes: ResourceType[] = [{
                id: 'all',
                name: i18next.t('ManageResourceView.all'),
                description: '',
                data_models: []
            }, ...res.data];
            const selectedResourceType: ResourceType | null = res.data.length ? res.data[0] : null;

            request().get('/api/sellingmodel', { params: {} }).then((res1) => {
                setData((oldData) => {
                    return {
                        ...oldData,
                        resourceTypes: resourceTypes,
                        selectedResourceType: selectedResourceType,
                        pricingModels: res1.data,
                    };
                });
            }).catch((_err) => {
                setData((oldData) => {
                    return {
                        ...oldData,
                        resourceTypes: resourceTypes,
                        selectedResourceType: selectedResourceType,
                        pricingModels: [],
                    };
                });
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



        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleTypeChange = (event: any) => {
        if (data.resourceTypes) {
            const resourceType = data.resourceTypes.find(item => item.id === event.target.value);

            setData((oldData) => {
                return {
                    ...oldData,
                    selectedResourceType: resourceType ?? null,
                };
            });
        }
    }

    const selectedResourceTypeId = data.selectedResourceType?.id ?? '';

    const getSelectedResourceType = () => {
        if (data.selectedResourceType?.id !== 'all')
            return data.selectedResourceType;
        return null;
    }

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ReservationView.title")} >
                <Box sx={{ flexGrow: 1 }} />
            </Header>
            <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column', p: 1 }}>
                <Box sx={{ display: 'flex', pb: 1, width: '100%' }}>
                    <TextField name="resource_type_id" value={selectedResourceTypeId ?? 'all'} label={i18next.t('ManageResourceView.resourceType')}
                        onChange={handleTypeChange} select size='small' sx={{ width: 400 }}>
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

                {data.resourceTypes.length > 0 && currentView === 'calendar' &&
                    <ReservationTimelineView selectedResourceType={getSelectedResourceType()} pricingModels={data.pricingModels} />
                }
                {data.resourceTypes.length > 0 && (currentView === 'checkin' || currentView === 'checkout') &&
                    <ReservationCheckInView selectedResourceType={getSelectedResourceType()} pricingModels={data.pricingModels} type={currentView} />
                }
                {data.resourceTypes.length > 0 && currentView === 'history' &&
                    <ReservationHistoryView selectedResourceType={getSelectedResourceType()} pricingModels={data.pricingModels} />
                }

            </Box>
        </Box >
    )
}

export default ReservationView

