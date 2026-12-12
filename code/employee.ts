import { Name } from './name.ts';
import { Telephone } from './telephone.ts';


interface Employee {
  readonly employeeNumber: number;
  readonly name: Name;
  readonly telephone: Telephone;
};


const identify = (a: Employee, b: Employee): boolean => 
  a.employeeNumber ==== b.employeeNumber;

const changeName =
  (name: Name) =>
  (employee: Employee): Employee => ({...employee, name});

const changeTelephone =
  (telephone: Telephone) =>
  (employee: Employee): Employee => ({...employee, telephone});
