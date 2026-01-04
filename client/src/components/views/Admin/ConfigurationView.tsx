import { Box, Typography, Grid2 as Grid, Card, CardContent, TextField, Button, CardHeader, MenuItem, CardMedia, Stack, IconButton } from "@mui/material";
import { ChangeEvent, useEffect } from "react";
import { useState } from "react";
import request from '../../../helpers/myAxios';
import { useNotify } from "../../hooks/NotifyProvider";
import i18next from "i18next";
import Header from "../../Header";
import { Trans } from "react-i18next";
import DeleteIcon from '@mui/icons-material/Delete';
import Configurations from "../../../types/Configurations";
import { TaxeTagEditor } from "../../TaxeTagEditor";

const reservationTypes = ['baseReservation', 'campingField'] as const;
type ReservationType = typeof reservationTypes[number];

const UploadImageComponent = (imagePreview: string | null, imageUid: string, label: string, buttonLabel: string, onChange: (e: ChangeEvent<HTMLInputElement>) => void, onDelete: () => void) => {

    return <Box sx={{ mt: 1, border: 1, borderColor: 'divider', borderRadius: 2, p: 2, mb: 2, display: 'flex', flexDirection: 'column', alignItems: 'right' }}>
        <Typography variant="caption" gutterBottom>
            {label}
        </Typography>

        <Card
            variant="outlined"
            sx={{
                maxWidth: 300,
                maxHeight: 200,
                mb: 1,
                overflow: "hidden",
                borderRadius: 2,
                boxShadow: 1,
            }}
        >
            <CardMedia
                component="img"
                image={imagePreview ?? `/api/images/${imageUid}`}
                sx={{
                    objectFit: "contain",
                    width: "100%",
                    height: 150,
                    backgroundColor: "#f5f5f5",
                }}
            />
        </Card>

        <Stack direction="row" spacing={2}>
            <Button variant="outlined" component="label">
                {buttonLabel}
                <input
                    hidden
                    accept="image/*"
                    type="file"
                    onChange={(e) => onChange(e)}
                />
            </Button>
            <IconButton aria-label="delete" size="small" onClick={_e => onDelete()}>
                <DeleteIcon fontSize="inherit" color="error" />
            </IconButton>
        </Stack>
    </Box>

}

const ConfigurationView = () => {

    const notify = useNotify();

    const emptyConfigs: Configurations = {
        reservation:
        {
            baseUrl: '',
            reservationType: 'baseReservation' as ReservationType, // Default value
            backgroundImageUid: '',
            infoMessage: ''
        },
        company:
        {
            name: '',
            email: '',
            website: '',
            phone: '',
            logoImageUid: '',
            address1: '',
            address2: '',
            city: '',
            state: '',
            zipcode: '',
            country: '',
        },
        campsite:
        {
            mapImageUid: '',
            licenceNumber: ''
        },
        emailTemplates: {
            reservationConfirmationTemplateHtml: '',
            reservationConfirmationSubjectText: '',
        },
        emailSms: {
            platform: "mailjet",
            emailSender: "",
            emailSenderName: "",
            smsPhoneNumberSender: "+1234567891",
            mailjet: {
                apiKey: "",
                secret: "",
            },
            smtp2go: {
                apiKey: "",
            },
        },
        payment: {
            platform: "stripe",
            stripe: {
                privateKey: "",
                publicKey: "",
                webhookUrl: "",
            },
            square: {
                accessToken: "",
                environment: "",
            },
        },

    };

    const [config, setConfig] = useState<Configurations>(emptyConfigs);

    const [logo, setLogo] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [backgroundImage, setBackgroundImage] = useState<File | null>(null);
    const [backgroundImagePreview, setBackgroundImagePreview] = useState<string | null>(null);
    const [campsiteMapImage, setCampsiteMapImage] = useState<File | null>(null);
    const [campsiteMapImagePreview, setCampsiteMapImagePreview] = useState<string | null>(null);
    const [browserIcon, setBrowserIcon] = useState<File | null>(null);
    const [browserIconPreview, setBrowserIconPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    useEffect(() => {
        request().get('/api/configuration', {}).then((res) => {
            if (res.data.reservation.baseUrl === undefined)
                res.data.reservation.baseUrl = window.location.origin;
            setConfig(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404) {

                const emptyConfigsWithBaseUrl = { ...emptyConfigs, reservation: { ...emptyConfigs.reservation, baseUrl: window.location.origin } };
                setConfig(emptyConfigsWithBaseUrl);
            }
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const handleChange = (section: string, key: string, value: string | object) => {
        setHasChanges(true);
        setConfig((prev: any) => ({
            ...prev,
            [section]: {
                ...prev[section as keyof typeof prev],
                [key]: value,
            },
        }));
    };

    const handleImageChange = (
        e: ChangeEvent<HTMLInputElement>,
        key: string
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setHasChanges(true);

        if (key === 'logo') {
            setLogo(file);
            const reader = new FileReader();
            reader.onload = () => {
                setLogoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
        else if (key === 'backgroundImage') {
            setBackgroundImage(file);
            const reader = new FileReader();
            reader.onload = () => {
                setBackgroundImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
        else if (key === 'campsiteMapImage') {
            setCampsiteMapImage(file);
            const reader = new FileReader();
            reader.onload = () => {
                setCampsiteMapImagePreview(reader.result as string);
            }
            reader.readAsDataURL(file);
        }
        else if (key === 'browserIcon') {
            setBrowserIcon(file);
            const reader = new FileReader();
            reader.onload = () => {
                setBrowserIconPreview(reader.result as string);
            }
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        setLoading(true);

        const configurations = { ...config };

        if (backgroundImage) {
            const formData = new FormData();
            formData.append('file', backgroundImage);

            await request().post('/api/image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            })
                .then((res) => {
                    configurations.reservation.backgroundImageUid = res.data;
                }).catch((err) => {
                    notify.error(err);
                })
        }

        if (logo) {
            const formData = new FormData();
            formData.append('file', logo);

            await request().post('/api/image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            })
                .then((res) => {
                    configurations.company.logoImageUid = res.data;
                }).catch((err) => {
                    notify.error(err);
                })
        }

        if (campsiteMapImage) {
            const formData = new FormData();
            formData.append('file', campsiteMapImage);
            await request().post('/api/image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            })
                .then((res) => {
                    if (!configurations.campsite)
                        configurations.campsite = { mapImageUid: res.data, licenceNumber: '' };
                    else
                        configurations.campsite.mapImageUid = res.data;
                }).catch((err) => {
                    notify.error(err);
                })
        }

        if (browserIcon) {
            const formData = new FormData();
            formData.append('file', browserIcon);
            await request().post('/api/image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            })
                .then((res) => {
                    configurations.reservation.iconUid = res.data;
                }).catch((err) => {
                    notify.error(err);
                })
        }

        request().post('/api/configuration', configurations)
            .then((_res) => {
            }).catch((err) => {
                notify.error(err);
            }).finally(() => {
                setLoading(false);
                setHasChanges(false);
            });
    };

    const handleImageDelete = (key: string) => {
        setHasChanges(true);

        if (key === 'logo') {
            setLogo(null);
            setLogoPreview(null);
            setConfig((prev: any) => ({
                ...prev,
                company: {
                    ...prev.company,
                    logoImageUid: '',
                }
            }));
        }
        else if (key === 'backgroundImage') {
            setBackgroundImage(null);
            setBackgroundImagePreview(null);
            setConfig((prev: any) => ({
                ...prev,
                reservation: {
                    ...prev.reservation,
                    backgroundImageUid: '',
                }
            }));
        }
        else if (key === 'campsiteMapImage') {
            setCampsiteMapImage(null);
            setCampsiteMapImagePreview(null);
            setConfig((prev: any) => ({
                ...prev,
                campsite: {
                    ...prev.campsite,
                    mapImageUid: '',
                }
            }));
        }
        else if (key === 'browserIcon') {
            setBrowserIcon(null);
            setBrowserIconPreview(null);
            setConfig((prev: any) => ({
                ...prev,
                reservation: {
                    ...prev.reservation,
                    iconUid: '',
                }
            }));
        }
    }

    return (
        <>
            {/* Sticky Header */}
            <Box sx={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider' }}  >
                <Header title={i18next.t("ConfigurationView.title")} >
                    <Button disabled={!hasChanges} sx={{ ml: 1, mr: 1 }} variant='contained' color='primary' onClick={handleSave}><Trans i18nKey='Buttons.save' /></Button>
                </Header>
            </Box>

            {/* Scrollable content */}
            <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }} >
                <Grid container spacing={2} padding={2}>

                    <Grid size={{ xs: 12, md: 12 }}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.company")} sx={{ backgroundColor: 'primary.light' }} />
                            <CardContent>
                                <Grid container spacing={2}>
                                    <Grid size={{ xs: 12, md: 6 }}>
                                        <TextField key={'name'} fullWidth label={i18next.t(`ConfigurationView.companyFields.name`)} value={config.company.name}
                                            onChange={(e) => handleChange('company', 'name', e.target.value)} margin="dense" />

                                        <TextField key={'email'} fullWidth label={i18next.t(`ConfigurationView.companyFields.email`)} value={config.company.email}
                                            onChange={(e) => handleChange('company', 'email', e.target.value)} margin="dense" />

                                        <TextField key={'website'} fullWidth label={i18next.t(`ConfigurationView.companyFields.website`)} value={config.company.website}
                                            onChange={(e) => handleChange('company', 'website', e.target.value)} margin="dense" />
                                        <TextField key={'phone'} fullWidth label={i18next.t(`ConfigurationView.companyFields.phone`)} value={config.company.phone}
                                            onChange={(e) => handleChange('company', 'phone', e.target.value)} margin="dense" />
                                    </Grid>
                                    <Grid size={{ xs: 12, md: 6 }}>
                                        <TextField key={'address1'} fullWidth label={i18next.t(`ConfigurationView.companyFields.address1`)} value={config.company.address1}
                                            onChange={(e) => handleChange('company', 'address1', e.target.value)} margin="dense" />
                                        <TextField key={'address2'} fullWidth label={i18next.t(`ConfigurationView.companyFields.address2`)} value={config.company.address2}
                                            onChange={(e) => handleChange('company', 'address2', e.target.value)} margin="dense" />
                                        <TextField key={'city'} fullWidth label={i18next.t(`ConfigurationView.companyFields.city`)} value={config.company.city}
                                            onChange={(e) => handleChange('company', 'city', e.target.value)} margin="dense" />
                                        <TextField key={'state'} fullWidth label={i18next.t(`ConfigurationView.companyFields.state`)} value={config.company.state}
                                            onChange={(e) => handleChange('company', 'state', e.target.value)} margin="dense" />
                                        <TextField key={'zipcode'} fullWidth label={i18next.t(`ConfigurationView.companyFields.zipcode`)} value={config.company.zipcode}
                                            onChange={(e) => handleChange('company', 'zipcode', e.target.value)} margin="dense" />
                                        <TextField key={'country'} fullWidth label={i18next.t(`ConfigurationView.companyFields.country`)} value={config.company.country}
                                            onChange={(e) => handleChange('company', 'country', e.target.value)} margin="dense" />
                                    </Grid>
                                </Grid>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid size={{ xs: 12, md: 12 }}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.style")} sx={{ backgroundColor: 'primary.light' }} />
                            <CardContent>
                                <Grid container spacing={2}>
                                    <Grid size={{ xs: 12, md: 6 }}>
                                        {UploadImageComponent(logoPreview, config.company.logoImageUid,
                                            i18next.t("ConfigurationView.logo"), i18next.t("ConfigurationView.uploadLogo"),
                                            (e) => handleImageChange(e, 'logo'), () => handleImageDelete('logo'))}
                                    </Grid><Grid size={{ xs: 12, md: 6 }}>
                                        {UploadImageComponent(backgroundImagePreview, config.reservation.backgroundImageUid,
                                            i18next.t("ConfigurationView.backgroundImage"), i18next.t("ConfigurationView.uploadBackgroundImage"),
                                            (e) => handleImageChange(e, 'backgroundImage'), () => handleImageDelete('backgroundImage'))}
                                    </Grid>
                                </Grid>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid size={{ xs: 12, md: 12 }}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.reservation")} sx={{ backgroundColor: 'primary.light' }} />
                            <CardContent>
                                <TextField fullWidth label={i18next.t("ConfigurationView.browserTitle")} value={config.reservation.title}
                                    onChange={(e) => handleChange('reservation', 'title', e.target.value)} margin="dense" />
                                {UploadImageComponent(browserIconPreview, config.reservation.iconUid || '',
                                    i18next.t("ConfigurationView.browserIcon"), i18next.t("ConfigurationView.uploadBrowserIcon"),
                                    (e) => handleImageChange(e, 'browserIcon'), () => handleImageDelete('browserIcon'))}

                                <TextField fullWidth label={i18next.t("ConfigurationView.baseUrl")} value={config.reservation.baseUrl}
                                    onChange={(e) => handleChange('reservation', 'baseUrl', e.target.value)} margin="dense" />
                                <TextField sx={{ mt: 1 }} fullWidth select label={i18next.t("ConfigurationView.reservationType")} value={config.reservation.reservationType}
                                    onChange={(e) => handleChange('reservation', 'reservationType', e.target.value)}>
                                    {reservationTypes.map((type) => (
                                        <MenuItem key={type} value={type}>
                                            {i18next.t(`ConfigurationView.reservationTypes.${type}`)}
                                        </MenuItem>
                                    ))}
                                </TextField>
                                <TextField key={'infoMessage'} fullWidth multiline label={i18next.t("ConfigurationView.infoMessage")}
                                    value={config.reservation.infoMessage} onChange={(e) => handleChange('reservation', 'infoMessage', e.target.value)}
                                    margin="dense" />

                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid size={{ xs: 12, md: 12 }}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.campsite.title")} sx={{ backgroundColor: 'primary.light' }} />
                            <CardContent>
                                {config.reservation.reservationType === 'campingField' &&
                                    <TextField key={'licenceNumber'} fullWidth multiline label={i18next.t(`ConfigurationView.campsite.licenceNumber`)}
                                        value={config.campsite?.licenceNumber || ''} onChange={(e) => handleChange('campsite', 'licenceNumber', e.target.value)}
                                        margin="dense" />
                                }

                                {config.reservation.reservationType === 'campingField' &&
                                    UploadImageComponent(campsiteMapImagePreview, config.campsite?.mapImageUid || '',
                                        i18next.t("ConfigurationView.campsite.mapImage"), i18next.t("ConfigurationView.uploadCampsiteMapImage"),
                                        (e) => handleImageChange(e, 'campsiteMapImage'), () => handleImageDelete('campsiteMapImage'))
                                }
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid size={{ xs: 12, xl: 6 }}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.payment")} sx={{ backgroundColor: 'primary.light' }} />
                            <CardContent>

                                <TextField fullWidth select label={i18next.t("ConfigurationView.currency")} value={config.payment.currency}
                                    onChange={(e) => handleChange('payment', 'currency', e.target.value)} sx={{ py: 1 }}>
                                    <MenuItem key={'CAD'} value={'CAD'}>CAD</MenuItem>
                                    <MenuItem key={'USD'} value={'USD'}>USD</MenuItem>
                                </TextField>

                                <TaxeTagEditor value={config.payment.taxes} onChange={(taxes) => handleChange('payment', 'taxes', taxes)} />

                                <TextField fullWidth select label={i18next.t("ConfigurationView.provider")} value={config.payment.platform}
                                    onChange={(e) => handleChange('payment', 'platform', e.target.value)}>
                                    <MenuItem key={'stripe'} value={'stripe'}>{i18next.t(`ConfigurationView.stripe`)}</MenuItem>
                                    <MenuItem key={'square'} value={'square'}>{i18next.t(`ConfigurationView.square`)}</MenuItem>
                                </TextField>
                                {config.payment.platform === 'stripe' &&
                                    <>
                                        <TextField key={'privateKey'} type="password" fullWidth label={i18next.t(`ConfigurationView.stripeFields.privateKey`)} value={config.payment.stripe.privateKey}
                                            onChange={(e) => handleChange('payment', 'stripe', { ...config.payment.stripe, privateKey: e.target.value })} margin="dense" />
                                        <TextField key={'publicKey'} fullWidth label={i18next.t(`ConfigurationView.stripeFields.publicKey`)} value={config.payment.stripe.publicKey}
                                            onChange={(e) => handleChange('payment', 'stripe', { ...config.payment.stripe, publicKey: e.target.value })} margin="dense" />
                                        <TextField key={'webhookUrl'} fullWidth label={i18next.t(`ConfigurationView.stripeFields.webhookUrl`)} value={config.payment.stripe.webhookUrl}
                                            onChange={(e) => handleChange('payment', 'stripe', { ...config.payment.stripe, webhookUrl: e.target.value })} margin="dense" />
                                    </>
                                }
                                {config.payment.platform === 'square' &&
                                    <>
                                        <TextField key={'accessToken'} type="password" fullWidth label={i18next.t(`ConfigurationView.squareFields.accessToken`)} value={config.payment.square.accessToken}
                                            onChange={(e) => handleChange('payment', 'square', { ...config.payment.square, accessToken: e.target.value })} margin="dense" />
                                        <TextField key={'applicationId'} fullWidth label={i18next.t(`ConfigurationView.squareFields.applicationId`)} value={config.payment.square.applicationId}
                                            onChange={(e) => handleChange('payment', 'square', { ...config.payment.square, applicationId: e.target.value })} margin="dense" />
                                        <TextField key={'locationId'} fullWidth label={i18next.t(`ConfigurationView.squareFields.locationId`)} value={config.payment.square.locationId}
                                            onChange={(e) => handleChange('payment', 'square', { ...config.payment.square, locationId: e.target.value })} margin="dense" />
                                    </>
                                }
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid size={{ xs: 12, xl: 6 }}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.emailSms")} sx={{ backgroundColor: 'primary.light' }} />
                            <CardContent>
                                <TextField key={'emailSender'} fullWidth label={i18next.t(`ConfigurationView.emailSender`)} value={config.emailSms.emailSender}
                                    onChange={(e) => handleChange('emailSms', 'emailSender', e.target.value)} margin="dense" />
                                <TextField key={'emailSenderName'} fullWidth label={i18next.t(`ConfigurationView.emailSenderName`)} value={config.emailSms.emailSenderName}
                                    onChange={(e) => handleChange('emailSms', 'emailSenderName', e.target.value)} margin="dense" />
                                <TextField key={'smsPhoneNumberSender'} fullWidth label={i18next.t(`ConfigurationView.smsPhoneNumberSender`)} value={config.emailSms.smsPhoneNumberSender}
                                    onChange={(e) => handleChange('emailSms', 'smsPhoneNumberSender', e.target.value)} margin="dense" />
                                <TextField fullWidth select label={i18next.t("ConfigurationView.provider")} value={config.emailSms.platform} sx={{ my: 1 }}
                                    onChange={(e) => handleChange('emailSms', 'platform', e.target.value)}>
                                    <MenuItem key={'mailjet'} value={'mailjet'}>{i18next.t(`ConfigurationView.mailjet`)}</MenuItem>
                                    <MenuItem key={'smtp2go'} value={'smtp2go'}>{i18next.t(`ConfigurationView.smtp2go`)}</MenuItem>
                                </TextField>
                                {config.emailSms.platform === 'mailjet' &&
                                    <>
                                        <TextField key={'apiKey'} fullWidth label={i18next.t(`ConfigurationView.mailjetFields.apiKey`)} value={config.emailSms.mailjet.apiKey}
                                            onChange={(e) => handleChange('emailSms', 'mailjet', { ...config.emailSms.mailjet, apiKey: e.target.value })} margin="dense" />
                                        <TextField key={'secret'} type="password" fullWidth label={i18next.t(`ConfigurationView.mailjetFields.secret`)} value={config.emailSms.mailjet.secret}
                                            onChange={(e) => handleChange('emailSms', 'mailjet', { ...config.emailSms.mailjet, secret: e.target.value })} margin="dense" />
                                    </>
                                }
                                {config.emailSms.platform === 'smtp2go' &&
                                    <TextField key={'apiKey'} type="password" fullWidth label={i18next.t(`ConfigurationView.smtp2goFields.apiKey`)} value={config.emailSms.smtp2go.apiKey}
                                        onChange={(e) => handleChange('emailSms', 'smtp2go', { ...config.emailSms.smtp2go, apiKey: e.target.value })} margin="dense" />
                                }
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            </Box >
        </>
    );

}

export default ConfigurationView;