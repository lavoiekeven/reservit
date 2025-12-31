import {
    Autocomplete,
    Box,
    Button,
    Card,
    CardContent,
    CardHeader,
    Divider,
    FormControlLabel,
    Grid2 as Grid,
    IconButton,
    Stack,
    Switch,
    TextField,
    Typography
} from "@mui/material";
import i18next from "i18next";
import { useEffect, useState } from "react";
import { Trans } from "react-i18next";
import request from '../../../../helpers/myAxios';
import { Notification, NotificationType } from "../../../../types/Notification";
import Header from "../../../Header";
import { useNotify } from "../../../hooks/NotifyProvider";
import NotificationEditorModal from "./NotificationEditorModal";
import { TagEditor } from "../../../TagEditor";
import { PlaceholdersInfoModal } from "./PlaceHolderInfoModal";
import { Info } from "@mui/icons-material";

export const NOTIFICATION_TYPES: NotificationType[] = [
    "confirmation",
    "reminder",
    "cancellation",
    "internal_last_minute_reservation",
    "internal_daily_new_reservations"
];


interface NotificationCardProps {
    notification: Notification;
    onChange: (n: Notification) => void;
    onSelect: (n: Notification) => void;
}

const NotificationCard = ({
    notification,
    onChange,
    onSelect
}: NotificationCardProps) => {
    const disabled = !notification.enabled;

    const handleReset = (): void => {
        request().get('/api/notification/template').then((res) => {
            const templates: Notification[] = res.data;
            const template = templates.find(t => t.type === notification.type);
            if (template) {
                onChange({ ...template });
            }
        }).catch((err) => { });
    }
    return (
        <Card variant="outlined">
            <CardHeader
                sx={{ backgroundColor: 'primary.light' }}
                title={i18next.t(`NotificationEditor.notification.${notification.type}.label`)}
                action={
                    <FormControlLabel
                        control={
                            <Switch
                                checked={notification.enabled}
                                onChange={(e) =>
                                    onChange({ ...notification, enabled: e.target.checked })
                                }
                            />
                        }
                        label={i18next.t(`NotificationEditor.enabled`)}
                    />
                }
            />

            <Typography variant="subtitle1" sx={{ pl: 2, pb: 2, backgroundColor: 'primary.light' }}>
                {i18next.t(`NotificationEditor.notification.${notification.type}.description`)}
            </Typography>

            <Divider />

            <CardContent>

                <Stack spacing={2}>
                    <TextField
                        label={i18next.t("NotificationEditor.subject")}
                        fullWidth
                        disabled={disabled}
                        value={notification.subject}
                        onChange={(e) =>
                            onChange({
                                ...notification,
                                subject: e.target.value,
                            })
                        }
                    />
                    <TagEditor
                        label={i18next.t("NotificationEditor.cc_email")}
                        disabled={disabled}
                        value={notification.cc_emails}
                        type="email"
                        onChange={(newValue) =>
                            onChange({ ...notification, cc_emails: newValue })
                        }
                    />

                    {notification.type === "reminder" &&
                        <TextField
                            label={i18next.t("NotificationEditor.reminder_delay_days")}
                            disabled={disabled}
                            type="number"
                            value={notification.reminder_delay_days ?? ""}
                            onChange={(e) =>
                                onChange({ ...notification, reminder_delay_days: parseInt(e.target.value) })
                            }
                        />
                    }

                    {notification.type !== "confirmation" && notification.type !== "cancellation" && notification.type !== "reminder" &&

                        <TagEditor
                            label={i18next.t("NotificationEditor.to_email")}
                            disabled={disabled}
                            value={notification.to_emails}
                            type="email"
                            onChange={(newValue) =>
                                onChange({ ...notification, to_emails: newValue })
                            }
                        />
                    }

                    <Box sx={{ display: 'flex', flexDirection: 'row', mt: 2 }}>
                        <Button disabled={disabled} variant="contained" onClick={() => onSelect(notification)} sx={{ maxWidth: "300px" }} >
                            {i18next.t("NotificationEditor.editContent")}
                        </Button>
                        <div style={{ flexGrow: 1 }} />
                        <Button disabled={disabled} variant="contained" onClick={() => handleReset()} sx={{ maxWidth: "300px" }} >
                            {i18next.t("Buttons.reset")}
                        </Button>
                    </Box>

                    {notification.type !== "internal_daily_new_reservations" &&
                        <Stack spacing={1}>
                            <FormControlLabel
                                control={
                                    <Switch
                                        disabled={disabled}
                                        checked={notification.send_sms ?? false}
                                        onChange={(e) =>
                                            onChange({ ...notification, send_sms: e.target.checked })
                                        }
                                    />
                                }
                                label={i18next.t(`NotificationEditor.sendSms`)}
                            />
                            <TextField
                                label={i18next.t("NotificationEditor.smsContent")}
                                disabled={disabled || !(notification.send_sms ?? false)}
                                value={notification.sms_content ?? ""}
                                onChange={(e) =>
                                    onChange({ ...notification, sms_content: e.target.value })
                                }
                            />
                            {notification.type !== "confirmation" && notification.type !== "cancellation" && notification.type !== "reminder" &&
                                <TagEditor
                                    label={i18next.t("NotificationEditor.smsToNumbers")}
                                    disabled={disabled || !(notification.send_sms ?? false)}
                                    value={notification.sms_to_numbers ?? []}
                                    type="phone"
                                    onChange={(newValue) => onChange({ ...notification, sms_to_numbers: newValue })}
                                />}
                            <TagEditor
                                label={i18next.t("NotificationEditor.smsCcNumbers")}
                                disabled={disabled || !(notification.send_sms ?? false)}
                                value={notification.sms_cc_numbers ?? []}
                                type="phone"
                                onChange={(newValue) =>
                                    onChange({ ...notification, sms_cc_numbers: newValue })
                                }
                            />
                        </Stack>}
                </Stack>
            </CardContent>
        </Card>
    );
}

const createEmptyNotification = (
    type: NotificationType
): Notification => ({
    type,
    enabled: false,
    subject: "",
    content_html: "",
    cc_emails: [],
    to_emails: []
});

export default function NotificationSettings() {
    const [notifications, setNotifications] = useState<Notification[]>(
        NOTIFICATION_TYPES.map(type => createEmptyNotification(type as NotificationType))
    );

    const [showPlaceholdersInfo, setShowPlaceholdersInfo] = useState(false);
    const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
    const [hasChanges, setHasChanges] = useState<boolean>(false);

    const notify = useNotify();

    useEffect(() => {
        request().get('/api/notification').then((res) => {
            setNotifications(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setNotifications([]);
            else
                notify.error(i18next.t('GateEditor.msgNoGateFound'));
        });
    }, []);

    const updateNotification = (
        index: number,
        updater: (n: Notification) => Notification
    ) => {
        setNotifications((prev) =>
            prev.map((n, i) => (i === index ? updater(n) : n))
        );
    };

    const handleSave = (): void => {

        request().post('/api/notification', notifications)
            .then((res) => {
            }).catch((err) => {
                notify.error(err);
            }).finally(() => {
                setHasChanges(false);
            });
    }

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            {/* Sticky Header */}
            <Box
                sx={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 10,
                    backgroundColor: 'background.paper',
                    borderBottom: '1px solid',
                    borderColor: 'divider'
                }}
            >
                <Header title={i18next.t("NotificationEditor.title")} >
                    <IconButton onClick={() => setShowPlaceholdersInfo(true)} >
                        <Info />
                    </IconButton>
                    <Button disabled={!hasChanges} sx={{ ml: 1, mr: 1 }} variant='contained' color='primary' onClick={handleSave}><Trans i18nKey='Buttons.save' /></Button>
                </Header>
            </Box>

            {/* Scrollable content */}
            <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
                <Grid container spacing={3}>
                    {notifications.map((notification, index) => (
                        <Grid size={{ xs: 12, xl: 6 }} key={notification.type}>
                            <NotificationCard
                                key={notification.type}
                                notification={notification}
                                onChange={(updated) => {
                                    setHasChanges(true);
                                    updateNotification(index, () => updated)
                                }
                                }
                                onSelect={(n) => setSelectedNotification(n)}
                            />
                        </Grid>
                    ))}
                </Grid>
            </Box>
            <NotificationEditorModal open={selectedNotification !== null} notification={selectedNotification} onAbort={() => setSelectedNotification(null)} />
            <PlaceholdersInfoModal open={showPlaceholdersInfo} onClose={() => setShowPlaceholdersInfo(false)} />
        </Box>
    );
}
