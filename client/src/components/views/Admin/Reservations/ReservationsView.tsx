import { Box, Button, MenuItem, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import i18next from 'i18next';
import React, { useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import { PricingModel } from '../../../../types/PricingModel';
import { Reservation } from '../../../../types/Reservation';
import { ResourceType } from '../../../../types/Resource';
import Header from '../../../Header';
import ReservationCheckInView from './ReservationCheckInView';
import ReservationHistoryView from './ReservationHistoryView';
import ReservationTimelineView from './ReservationTimelineView';
import { Trans } from 'react-i18next';
import ReservationEditorModal from './ReservationEditorModal';

interface ReservationViewData {
    loading: boolean,
    resourceTypes: ResourceType[],
    selectedResourceType: ResourceType | null,
    pricingModels: PricingModel[],
    openReservationEditor: boolean,
    editReservation: Reservation | null,
    defaultResourceId?: string,
    defaultStartDate?: Date | null
}

function ReservationView() {


    const [forceRedraw, setForceRedraw] = React.useState(0);
    const [currentView, setCurrentView] = React.useState<'calendar' | 'checkin' | 'checkout' | 'history'>('calendar');
    const [state, setState] = useState<ReservationViewData>({
        loading: true, resourceTypes: [], selectedResourceType: null, pricingModels: [],
        openReservationEditor: false, editReservation: null, defaultResourceId: undefined, defaultStartDate: undefined
    });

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
                setState((oldData) => {
                    return {
                        ...oldData,
                        resourceTypes: resourceTypes,
                        selectedResourceType: selectedResourceType,
                        pricingModels: res1.data,
                    };
                });
            }).catch((_err) => {
                setState((oldData) => {
                    return {
                        ...oldData,
                        resourceTypes: resourceTypes,
                        selectedResourceType: selectedResourceType,
                        pricingModels: [],
                    };
                });
            });
        }).catch((_err) => {
            setState((oldData) => {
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
        if (state.resourceTypes) {
            const resourceType = state.resourceTypes.find(item => item.id === event.target.value);

            setState((oldData) => {
                return {
                    ...oldData,
                    selectedResourceType: resourceType ?? null,
                };
            });
        }
    }

    const handleAddReservation = () => {
        setState(oldState => ({
            ...oldState,
            openReservationEditor: true,
            editReservation: null,
        }));
    }

    const selectedResourceTypeId = state.selectedResourceType?.id ?? '';

    const getSelectedResourceType = () => {
        if (state.selectedResourceType?.id !== 'all')
            return state.selectedResourceType;
        return null;
    }

    function handleRefreshActiveView() {
        setForceRedraw(old => old + 1);
    }

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ReservationView.title")} >
                <Box sx={{ flexGrow: 1 }} />
                <Button variant='contained' color='primary' onClick={handleAddReservation}><Trans i18nKey='Buttons.addReservation' /></Button>
            </Header>
            <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column', p: 1 }}>
                <Box sx={{ display: 'flex', pb: 1, width: '100%' }}>
                    <TextField name="resource_type_id" value={selectedResourceTypeId ?? 'all'} label={i18next.t('ManageResourceView.resourceType')}
                        onChange={handleTypeChange} select size='small' sx={{ width: 400 }}>
                        {state.resourceTypes.map(item => { return <MenuItem key={item.id} value={item.id?.toString()}>{item.name}</MenuItem> })}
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

                {state.resourceTypes.length > 0 && currentView === 'calendar' &&
                    <ReservationTimelineView selectedResourceType={getSelectedResourceType()} pricingModels={state.pricingModels} forceRedraw={forceRedraw}
                        onEditReservation={(reservation, defaultResourceId, defaultStartDate) => {
                            setState(oldState => ({ ...oldState, openReservationEditor: true, editReservation: reservation, defaultResourceId: defaultResourceId, defaultStartDate: defaultStartDate }));
                        }} />
                }
                {state.resourceTypes.length > 0 && (currentView === 'checkin' || currentView === 'checkout') &&
                    <ReservationCheckInView selectedResourceType={getSelectedResourceType()} pricingModels={state.pricingModels} type={currentView} forceRedraw={forceRedraw}
                        onEditReservation={(reservation) => {
                            setState(oldState => ({ ...oldState, openReservationEditor: true, editReservation: reservation }));
                        }} />
                }
                {state.resourceTypes.length > 0 && currentView === 'history' &&
                    <ReservationHistoryView selectedResourceType={getSelectedResourceType()} pricingModels={state.pricingModels} forceRedraw={forceRedraw}
                        onEditReservation={(reservation) => {
                            setState(oldState => ({ ...oldState, openReservationEditor: true, editReservation: reservation }));
                        }}
                    />
                }
            </Box>
            <ReservationEditorModal open={state.openReservationEditor} editReservation={state.editReservation}
                resourceTypes={state.resourceTypes} sellingModels={state.pricingModels} selectedResourceType={state.selectedResourceType}
                defaultResourceId={state.defaultResourceId} defaultStartDate={state.defaultStartDate}
                onAbort={() => {
                    setState(oldState => ({ ...oldState, openReservationEditor: false, editReservation: null }));
                    handleRefreshActiveView();
                }}
                onSave={() => {
                    setState(oldState => ({ ...oldState, openReservationEditor: false, editReservation: null }));
                    handleRefreshActiveView();
                }} />
        </Box >
    )
}

export default ReservationView

