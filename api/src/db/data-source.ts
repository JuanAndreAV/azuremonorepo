import 'dotenv/config';
import { DataSource } from 'typeorm';
import { opcionesBd } from './typeorm.config';

export default new DataSource(opcionesBd());