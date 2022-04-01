import { IBooleanData, IComboBoxData, IComboBoxMultipleData, IData, ILengthData, INumberData, IResourceType, IStringData, ISurfaceData, IVolumeData } from './../data/IResource';

export const makeResourceDatas = (resourceType: IResourceType | null | undefined): any => {
    let datas: any = {};
    if (resourceType) {
        resourceType.dataModels.forEach(item => {
            switch (item.type) {
                case "boolean":
                    const bdata: IBooleanData = { type: item.type, value: false };
                    datas[item.uuid] = bdata as IData;
                    break;
                case "string":
                    const sdata: IStringData = { type: item.type, value: "" };
                    datas[item.uuid] = sdata as IData;
                    break;
                case "number":
                    const ndata: INumberData = { type: item.type, value: "" };
                    datas[item.uuid] = ndata as IData;
                    break;
                case "length":
                    const ledata: ILengthData = { type: item.type, value: "", unit: item.defaultUnit ? item.defaultUnit : 'm' };
                    datas[item.uuid] = ledata as IData;
                    break;
                case "surface":
                    const sudata: ISurfaceData = { type: item.type, width: "", length: '', unit: item.defaultUnit ? item.defaultUnit : 'm' };
                    datas[item.uuid] = sudata as IData;
                    break;
                case "volume":
                    const vdata: IVolumeData = { type: item.type, width: "", length: '', height: '', unit: item.defaultUnit ? item.defaultUnit : 'm' };
                    datas[item.uuid] = vdata as IData;
                    break;
                case "combobox":
                    const cdata: IComboBoxData = { type: item.type, value: "" };
                    datas[item.uuid] = cdata as IData;
                    break;
                case "combobox_multiple":
                    const cmdata: IComboBoxMultipleData = { type: item.type, value: [] };
                    datas[item.uuid] = cmdata as IData;
                    break;
            }
        });
    }

    return datas;
}